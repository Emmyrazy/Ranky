import pandas as pd
import numpy as np
import warnings
warnings.filterwarnings('ignore')

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error
import xgboost as xgb
import shap
import joblib

# Optional: RDKit for molecular features
try:
    from rdkit import Chem
    from rdkit.Chem import Descriptors, rdMolDescriptors
    RDKit_AVAILABLE = True
except ImportError:
    RDKit_AVAILABLE = False
    print("RDKit not installed. Molecular features will be skipped.")

# ====================== 1. SYNTHETIC DATA GENERATION ======================
def generate_synthetic_data(n_samples=5000):
    np.random.seed(42)
    data = pd.DataFrame({
        'drug_id': [f"DRUG_{i:05d}" for i in range(n_samples)],
        'smiles': ['CC(=O)OC1=CC=CC=C1C(=O)O'] * n_samples,  # Aspirin-like placeholder
        'molecular_weight': np.random.normal(350, 150, n_samples).clip(100, 800),
        'logp': np.random.normal(2.5, 1.5, n_samples).clip(-2, 8),
        'num_h_donors': np.random.randint(0, 8, n_samples),
        'num_h_acceptors': np.random.randint(1, 12, n_samples),
        'efficacy_effect_size': np.random.beta(5, 2, n_samples) * 1.5,  # Cohen's d like
        'nnt': np.random.exponential(15, n_samples).clip(2, 100),
        'ae_frequency': np.random.beta(2, 8, n_samples),  # Adverse event rate
        'serious_ae_rate': np.random.beta(1, 15, n_samples),
        'impurity_level': np.random.beta(2, 10, n_samples) * 2.0,
        'batch_failure_rate': np.random.beta(1, 20, n_samples),
        'gmp_compliance_score': np.random.beta(8, 2, n_samples) * 100,
        'cost_per_qaly': np.random.lognormal(8, 1.2, n_samples).clip(100, 50000),
        'market_share': np.random.beta(3, 7, n_samples),
        'real_world_effectiveness': np.random.normal(75, 15, n_samples).clip(20, 98),
    })
    
    # Generate target scores (ground truth for training) - Higher safety is better
    data['efficacy_score'] = (data['efficacy_effect_size'] * 40 + 
                             (100 - data['nnt']) * 0.4).clip(0, 100)
    data['safety_score'] = (100 - data['ae_frequency']*100).clip(0, 100) # Simple inverse logic for safety
    data['quality_score'] = (data['gmp_compliance_score'] * 0.7 + 
                            (100 - data['impurity_level']*30)).clip(0, 100)
    data['overall_score'] = (0.35*data['efficacy_score'] + 
                            0.30*data['safety_score'] + 
                            0.20*data['quality_score'] + 
                            0.15*data['real_world_effectiveness']).clip(0, 100)
    
    data['risk_tier'] = pd.cut(data['overall_score'], 
                               bins=[0, 50, 70, 85, 100], 
                               labels=['Red', 'Amber', 'Yellow', 'Green'])
    
    return data

# ====================== 2. FEATURE ENGINEERING ======================
def extract_molecular_features(smiles):
    feat_names = ['molwt', 'logp_mol', 'h_donors', 'h_acceptors', 'tpsa', 'rotatable_bonds', 'aromatic_rings']
    if not RDKit_AVAILABLE:
        return pd.Series([0]*7, index=feat_names)
    try:
        mol = Chem.MolFromSmiles(smiles)
        if mol is None:
            return pd.Series([0]*7, index=feat_names)
        feats = {
            'molwt': Descriptors.MolWt(mol),
            'logp_mol': Descriptors.MolLogP(mol),
            'h_donors': Descriptors.NumHDonors(mol),
            'h_acceptors': Descriptors.NumHAcceptors(mol),
            'tpsa': Descriptors.TPSA(mol),
            'rotatable_bonds': rdMolDescriptors.CalcNumRotatableBonds(mol),
            'aromatic_rings': rdMolDescriptors.CalcNumAromaticRings(mol),
        }
        return pd.Series(feats)
    except:
        return pd.Series([0]*7, index=feat_names)

def get_raw_features(df):
    feature_cols = ['molecular_weight', 'logp', 'num_h_donors', 'num_h_acceptors',
                    'efficacy_effect_size', 'nnt', 'ae_frequency', 'serious_ae_rate',
                    'impurity_level', 'batch_failure_rate', 'gmp_compliance_score',
                    'cost_per_qaly', 'market_share', 'real_world_effectiveness']
    
    X = df[feature_cols].copy()
    
    if RDKit_AVAILABLE:
        mol_feats = df['smiles'].apply(extract_molecular_features)
        X = pd.concat([X, mol_feats], axis=1)
        
    return X

def prepare_features(df):
    X = get_raw_features(df)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    return X_scaled, X.columns, scaler

# ====================== 3. MODEL TRAINING ======================
def train_models(data):
    X_scaled, feature_names, scaler = prepare_features(data)
    y_overall = data['overall_score']
    
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y_overall, test_size=0.2, random_state=42
    )
    
    # Main Regression Model
    model = xgb.XGBRegressor(
        n_estimators=400,
        learning_rate=0.05,
        max_depth=6,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42
    )
    model.fit(X_train, y_train)
    
    # Predictions & Evaluation
    preds = model.predict(X_test)
    rmse = np.sqrt(mean_squared_error(y_test, preds))
    print(f"Overall Score RMSE: {rmse:.2f}")
    
    # SHAP Explainer
    explainer = shap.TreeExplainer(model)
    
    return model, explainer, feature_names, scaler, X_test

# ====================== 4. APPRAISAL CLASS ======================
class PharmaAppraisalSystem:
    def __init__(self, model, explainer, feature_names, scaler):
        self.model = model
        self.explainer = explainer
        self.feature_names = feature_names
        self.scaler = scaler
    
    def appraise(self, drug_dict):
        """drug_dict: dictionary with all input features"""
        df = pd.DataFrame([drug_dict])
        X = get_raw_features(df)
        X = X[self.feature_names] if hasattr(self.feature_names, '__iter__') else X
        X_scaled = self.scaler.transform(X)
        
        score = self.model.predict(X_scaled)[0]
        tier = self._assign_tier(score)
        
        # SHAP explanation
        shap_values = self.explainer.shap_values(X_scaled)
        
        return {
            "drug_id": drug_dict.get('drug_id', 'UNKNOWN'),
            "overall_score": round(float(score), 2),
            "risk_tier": tier,
            "confidence": round(95 - abs(score - 75) * 0.1, 1),  # Mock confidence
            "top_contributors": self._get_top_features(X.iloc[0], shap_values[0])
        }
    
    def _assign_tier(self, score):
        if score >= 75: return "Green (Excellent)" # Was 85
        elif score >= 60: return "Yellow (Good)"   # Was 70
        elif score >= 40: return "Amber (Caution)" # Was 50
        else: return "Red (High Risk)"
    
    def _get_top_features(self, row, shap_vals):
        contrib = pd.Series(shap_vals, index=self.feature_names)
        return contrib.abs().sort_values(ascending=False).head(5).to_dict()

# ====================== 5. MAIN EXECUTION & DASHBOARD ======================
if __name__ == "__main__":
    print("Generating synthetic pharmaceutical data...")
    data = generate_synthetic_data(5000)
    
    print("Training models...")
    model, explainer, feature_names, scaler, X_test = train_models(data)
    
    print("Initializing Appraisal System...")
    ppas = PharmaAppraisalSystem(model, explainer, feature_names, scaler)
    
    # Example appraisal
    example_drug = {
        'drug_id': 'DRUG_TEST_001',
        'smiles': 'CC(=O)OC1=CC=CC=C1C(=O)O',
        'molecular_weight': 180.16,
        'logp': 1.19,
        'num_h_donors': 2,
        'num_h_acceptors': 4,
        'efficacy_effect_size': 1.2,
        'nnt': 8,
        'ae_frequency': 0.12,
        'serious_ae_rate': 0.02,
        'impurity_level': 0.3,
        'batch_failure_rate': 0.01,
        'gmp_compliance_score': 98,
        'cost_per_qaly': 8500,
        'market_share': 0.45,
        'real_world_effectiveness': 88
    }
    
    result = ppas.appraise(example_drug)
    print("\n=== APPRAISAL RESULT ===")
    print(result)
    
    # Optional: Save model
    joblib.dump(ppas, 'pharma_appraisal_model.pkl')
    print("\nModel saved as 'pharma_appraisal_model.pkl'")
