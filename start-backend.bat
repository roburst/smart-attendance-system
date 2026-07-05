@echo off
cd backend
if not exist venv python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
if not exist attendance.db python seed_data.py
uvicorn app.main:app --reload --port 8000
