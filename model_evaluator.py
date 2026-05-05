import json
import numpy as np
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Any
import uvicorn

# ==========================================
# 1. CORE EVALUATION FUNCTIONS
# ==========================================

def evaluate_model(y_true, y_pred, labels=None):
    """
    Evaluates model performance using standard metrics and prepares data for frontend charts.
    """
    # Ensure inputs are not empty
    if not list(y_true) or not list(y_pred):
        return {
            "metrics": {"accuracy": 0, "precision": 0, "recall": 0, "f1_score": 0},
            "confusion_matrix": [],
            "chart_data": [],
            "labels": []
        }

    # 1. Calculate Standard Metrics
    # We use 'weighted' average to support multi-class evaluation naturally
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred, average='weighted', zero_division=0)
    recall = recall_score(y_true, y_pred, average='weighted', zero_division=0)
    f1 = f1_score(y_true, y_pred, average='weighted', zero_division=0)

    # 2. Generate Confusion Matrix
    if labels is None:
        # Sort labels to ensure consistent matrix order
        labels = sorted(list(set(y_true) | set(y_pred)))
    
    cm = confusion_matrix(y_true, y_pred, labels=labels)

    # 3. Prepare Data for Frontend Charts (Recharts compatible)
    chart_data = []
    for i, actual_label in enumerate(labels):
        for j, predicted_label in enumerate(labels):
            chart_data.append({
                "actual": str(actual_label),
                "predicted": str(predicted_label),
                "value": int(cm[i][j])
            })

    results = {
        "metrics": {
            "accuracy": round(float(accuracy), 4),
            "precision": round(float(precision), 4),
            "recall": round(float(recall), 4),
            "f1_score": round(float(f1), 4)
        },
        "confusion_matrix": cm.tolist(),
        "chart_data": chart_data,
        "labels": [str(l) for l in labels]
    }

    return results


# ==========================================
# 2. FASTAPI INTEGRATION (Integration-Ready)
# ==========================================

app = FastAPI(title="Pharmaceutical ML Model Evaluator", version="1.0.0")

class EvalPayload(BaseModel):
    y_true: List[Any]
    y_pred: List[Any]
    labels: Optional[List[str]] = None

@app.post("/evaluate")
async def evaluate_endpoint(payload: EvalPayload):
    """
    API Endpoint to evaluate model performance.
    """
    try:
        results = evaluate_model(payload.y_true, payload.y_pred, labels=payload.labels)
        return {"status": "success", "results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "online", "message": "Model Evaluation Module is active."}


# ==========================================
# 3. EXAMPLE USAGE / MOCK DATA
# ==========================================

if __name__ == "__main__":
    print("--- Running Internal Evaluation Test ---")
    
    # Mock data: 0=Low Risk, 1=Medium Risk, 2=High Risk
    y_test =      ["Low", "Low", "Medium", "Medium", "High", "High", "Low", "Medium", "High", "Low"]
    y_predicted = ["Low", "Low", "Medium", "High", "High", "Medium", "Low", "Medium", "High", "Medium"]

    labels = ["Low", "Medium", "High"]
    
    eval_results = evaluate_model(y_test, y_predicted, labels=labels)

    print("\nSAMPLE EVALUATION RESULTS (JSON):")
    print(json.dumps(eval_results, indent=2))

    print("\n--- Summary Metrics ---")
    m = eval_results['metrics']
    print(f"Accuracy:  {m['accuracy'] * 100}%")
    print(f"F1 Score:  {m['f1_score'] * 100}%")
    
    print("\n----------------------------------------")
    print("Starting FastAPI Server on http://0.0.0.0:8001")
    print("Try sending a POST request to http://0.0.0.0:8001/evaluate")
    print("----------------------------------------")
    
    # Start the server (using port 8001 to avoid conflict with data processor)
    uvicorn.run(app, host="0.0.0.0", port=8001)
