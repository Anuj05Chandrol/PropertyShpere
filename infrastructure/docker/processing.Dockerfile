FROM python:3.12-slim
WORKDIR /app
COPY python-service/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --uid 10001 properties
COPY python-service/app app
USER properties
EXPOSE 8000
CMD ["python","-m","uvicorn","app.main:app","--host","0.0.0.0","--port","8000","--no-access-log"]
