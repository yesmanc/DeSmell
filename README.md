# DeSmell Dashboard

A comprehensive dashboard for analyzing, visualizing, and managing software project quality metrics and code smells. This tool integrates with Git to import repositories and provides deep insights into code base health using static analysis.

## 🚀 Features

- **Project Management**: Import and manage multiple Git repositories.
- **Code Quality Analysis**: Automated analysis of code metrics and smells (powered by tools like Pylint).
- **Interactive Dashboard**:
  - Visualizations using **Plotly**.
  - Detailed "Overview" and "Modules" views.
- **Code Browser**: Integrated **Monaco Editor** for viewing source code directly in the browser.
- **Customizable Quality Profiles**: Configure quality settings and thresholds.
- **User Management**: Secure authentication and user administration.

## 🛠️ Tech Stack

### Frontend
- **Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Visualizations**: [Plotly.js](https://plotly.com/javascript/)
- **Code Editor**: [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- **Routing**: [React Router](https://reactrouter.com/)

### Backend
- **Framework**: [Flask](https://flask.palletsprojects.com/)
- **Database**: [MongoDB](https://www.mongodb.com/)
- **Git Integration**: [GitPython](https://gitpython.readthedocs.io/)
- **Analysis**: Pylint, Jupyter integration.

### Infrastructure
- **Containerization**: [Docker](https://www.docker.com/) & Docker Compose

## 🏁 Getting Started

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed on your machine.
- [Docker Compose](https://docs.docker.com/compose/install/) (usually included with Docker Desktop/Engine).

### Installation & Running

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd dashboard
   ```

2. **Start the application:**
   Run the following command to build and start all services (Frontend, Backend, Database):
   ```bash
   docker-compose up --build
   ```

3. **Access the application:**
   - **Frontend**: Open [http://localhost:5173](http://localhost:5173) in your browser.
   - **Backend API**: Accessible at [http://localhost:5000](http://localhost:5000).

### Development Structure

- `frontend/`: React application source code.
- `backend/`: Flask API and analysis workers.
- `docker-compose.yaml`: Orchestration for dev services (includes hot-reloading).

## 🧪 Development

The project is configured for a smooth developer experience:
- **Frontend**: Changes in `frontend/src` invoke HMR (Hot Module Replacement) via Vite.
- **Backend**: Changes in `backend/src` trigger an auto-restart of the Flask server.
