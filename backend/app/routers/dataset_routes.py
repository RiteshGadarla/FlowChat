from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.dataset_model import Dataset
from app.utils.csv_to_table import process_csv_to_table
from app.utils.logger import logger

router = APIRouter()

@router.post("/upload-dataset")
async def upload_dataset(
    name: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")

    try:
        # process_csv_to_table replaces '.csv' and generates a safe table name
        table_name = process_csv_to_table(file.file, name)
    except Exception as e:
        logger.error(f"Failed to process CSV {name}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process CSV: {str(e)}")

    # Store dataset metadata
    dataset = Dataset(name=name, table_name=table_name)
    db.add(dataset)
    db.commit()
    db.refresh(dataset)

    return {
        "message": "Dataset uploaded successfully", 
        "dataset": {
            "name": dataset.name, 
            "table": dataset.table_name
        }
    }

@router.get("/datasets")
def list_datasets(db: Session = Depends(get_db)):
    datasets = db.query(Dataset).order_by(Dataset.uploaded_at.desc()).all()
    # Return as requested by instructions
    return [{
        "name": d.name, 
        "table": d.table_name
    } for d in datasets]
