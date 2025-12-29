FROM python:3.10-slim

# Install system dependencies for PostgreSQL and PostGIS
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

EXPOSE 5000

WORKDIR /app

# Copy requirements and install Python packages
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Run Flask application
CMD ["flask", "run", "--host", "0.0.0.0"]