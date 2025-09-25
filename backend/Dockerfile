FROM python:3.13.2

# Install Node.js
RUN curl -fsSL https://deb.nodesource.com/setup_24.x | bash - && \
    apt-get install -y nodejs

WORKDIR /app
COPY . .

RUN pip install -r requirements.txt

# Install jscpd globally
RUN npm install -g jscpd

ENTRYPOINT [ "flask", "--app", "src", "run", "--debug", "--host", "0.0.0.0"]
