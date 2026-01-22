# Base stage with common dependencies
FROM python:3.13.2-slim AS base

# Install Git and Node.js (needed for jscpd and GitPython)
RUN apt-get update && \
    apt-get install -y curl git && \
    curl -fsSL https://deb.nodesource.com/setup_24.x | bash - && \
    apt-get install -y nodejs && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements first for better caching
COPY requirements.txt .

# Development stage
FROM base AS development

RUN pip install --no-cache-dir -r requirements.txt

# Install jscpd globally
RUN npm install -g jscpd

COPY . .

EXPOSE 5000

ENV FLASK_ENV=development
ENV FLASK_DEBUG=1

CMD ["flask", "--app", "src", "run", "--debug", "--host", "0.0.0.0"]

# Production stage
FROM base AS production

RUN pip install --no-cache-dir -r requirements.txt && \
    pip install --no-cache-dir gunicorn

# Install jscpd globally
RUN npm install -g jscpd

COPY . .

EXPOSE 8000

ENV FLASK_ENV=production
ENV FLASK_DEBUG=0

# Use gunicorn for production with multiple workers
# Use the application factory pattern
# Increased timeout to 600s (10 minutes) for long-running pylint analysis
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 4 --timeout 600 'src:create_app()'"]