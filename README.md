# ArcadeVerse — Online Gaming Platform for Kids

Colorful, kid-friendly Online Gaming Platform built with **HTML, CSS, JavaScript**, **FastAPI**, **Flask**, and **PostgreSQL**, ready for local execution or one-click deployment on **Render** (`render.yaml`).

## Run Locally (Windows PowerShell)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
