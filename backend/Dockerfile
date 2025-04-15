FROM python:3.13.2

WORKDIR /app
COPY . .

RUN pip install -r requirements.txt

ENTRYPOINT [ "flask", "--app", "src", "run", "--debug", "--host", "0.0.0.0"]
