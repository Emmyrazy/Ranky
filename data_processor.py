import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
import uvicorn

# ==========================================
# 1. CORE DATA PROCESSING FUNCTIONS
# ==========================================

def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans the dataset by removing duplicates and handling missing values.
    """
    # Create a copy to avoid SettingWithCopyWarning
    df_clean = df.copy()
    
    # Remove complete duplicates
    df_clean.drop_duplicates(inplace=True)
    
    # Handle missing values: 
    # For numeric columns, fill with the median
    numeric_cols = df_clean.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        if df_clean[col].isnull().any():
            df_clean[col] = df_clean[col].fillna(df_clean[col].median())
            
    # For categorical/string columns, fill with "Unknown" or drop if critical
    categorical_cols = df_clean.select_dtypes(include=['object']).columns
    for col in categorical_cols:
        if df_clean[col].isnull().any():
            df_clean[col] = df_clean[col].fillna('Unknown')
            
    return df_clean

def normalize_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Normalizes numeric features to be between 0 and 1.
    Specifically targeting scoring fields commonly found in pharma datasets.
    """
    df_norm = df.copy()
    scaler = MinMaxScaler()
    
    # Attempt to normalize specific target columns if they exist
    target_columns = ['Clinical Trial Score', 'Side Effects Score', 'Effectiveness Score']
    
    # Find which target columns actually exist in the dataframe
    cols_to_scale = [col for col in target_columns if col in df_norm.columns]
    
    # Fallback to all numeric columns if none of the specific ones exist
    if not cols_to_scale:
        cols_to_scale = df_norm.select_dtypes(include=[np.number]).columns.tolist()
        
    if cols_to_scale:
        df_norm[cols_to_scale] = scaler.fit_transform(df_norm[cols_to_scale])
        
    return df_norm

def select_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Selects only the relevant features for the ML model, dropping noisy metadata.
    """
    # Columns we ideally want to keep for modeling
    desired_features = [
        'Drug Name', 'Chemical Composition', 
        'Clinical Trial Score', 'Side Effects Score', 'Effectiveness Score'
    ]
    
    # Keep only the columns that actually exist in the dataframe
    selected_cols = [col for col in desired_features if col in df.columns]
    
    if selected_cols:
        return df[selected_cols]
    
    # If none of the specific columns match, return the original (fallback)
    return df

def process_pipeline(raw_data: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Master function that runs the entire data processing pipeline.
    """
    if not raw_data:
        return []
        
    # 1. Convert to Pandas DataFrame
    df = pd.DataFrame(raw_data)
    
    # 2. Run Pipeline Steps
    df = clean_data(df)
    df = select_features(df)
    df = normalize_data(df)
    
    # 3. Convert back to list of dictionaries
    return df.to_dict(orient='records')


# ==========================================
# 2. FASTAPI INTEGRATION
# ==========================================

app = FastAPI(title="Pharmaceutical ML Data Processor", version="1.0.0")

class DatasetPayload(BaseModel):
    data: List[Dict[str, Any]]

@app.post("/process")
async def process_dataset(payload: DatasetPayload):
    """
    API Endpoint to process a raw pharmaceutical dataset.
    """
    try:
        processed_data = process_pipeline(payload.data)
        return {"status": "success", "processed_records": len(processed_data), "data": processed_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Data processing failed: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "online", "message": "Data Processing Module is active."}


# ==========================================
# 3. EXAMPLE USAGE / MOCK DATA
# ==========================================

if __name__ == "__main__":
    print("--- Running Internal Processing Test ---")
    
    # Mock Raw Dataset (includes a duplicate, missing values, and unnormalized scores)
    mock_raw_data = [
        {"ID": 1, "Drug Name": "Paracetamol", "Chemical Composition": "C8H9NO2", "Clinical Trial Score": 85, "Side Effects Score": 15, "Effectiveness Score": 90, "Metadata": "Ignore"},
        {"ID": 2, "Drug Name": "Ibuprofen", "Chemical Composition": "C13H18O2", "Clinical Trial Score": None, "Side Effects Score": 25, "Effectiveness Score": 80, "Metadata": "Ignore"},
        {"ID": 3, "Drug Name": "Aspirin", "Chemical Composition": None, "Clinical Trial Score": 75, "Side Effects Score": 20, "Effectiveness Score": 85, "Metadata": "Ignore"},
        {"ID": 3, "Drug Name": "Aspirin", "Chemical Composition": None, "Clinical Trial Score": 75, "Side Effects Score": 20, "Effectiveness Score": 85, "Metadata": "Ignore"}, # Duplicate
    ]
    
    print("\nRAW DATA INPUT:")
    for row in mock_raw_data:
        print(row)
        
    print("\n--- Processing ---")
    processed_result = process_pipeline(mock_raw_data)
    
    print("\nPROCESSED DATA OUTPUT:")
    for row in processed_result:
        print(row)
        
    print("\n----------------------------------------")
    print("Starting FastAPI Server on http://0.0.0.0:8000")
    print("Try sending a POST request to http://0.0.0.0:8000/process")
    print("----------------------------------------")
    
    # Start the server
    uvicorn.run(app, host="0.0.0.0", port=8000)
