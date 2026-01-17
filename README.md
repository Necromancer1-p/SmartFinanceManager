# 💰 Smart Finance Manager

> A full-stack personal finance tracker built with **Flask** and **React**. Track expenses, visualize trends, and master your money.

![Project Banner](https://via.placeholder.com/1000x300?text=Smart+Finance+Manager+Dashboard)
*(Add a screenshot of your dashboard here later)*

## 🚀 About The Project

**Smart Finance Manager** is a robust web application designed to help users manage their personal finances effectively. It allows users to log income and expenses, view detailed analytics via interactive charts, and export reports for offline use.

Built with a **modular architecture** (Flask Blueprints), it ensures code scalability and security best practices.

### ✨ Key Features

* **🔐 Secure Authentication**: User registration and login system with hashed passwords (BCrypt).
* **📊 Interactive Dashboard**:
    * **Expense Breakdown**: Doughnut charts to see where money goes.
    * **Trend Analysis**: Line charts to track daily spending habits.
    * **Income vs Expense**: Bar charts for quick monthly overviews.
* **💸 Transaction Management**: Full CRUD (Create, Read, Update, Delete) capabilities for transactions.
* **🔎 Smart Filters**: Filter transactions by Date Range or Category search.
* **📂 Export Reports**: Download your financial data as **PDF** or **Excel (CSV)** with one click.
* **👤 Profile Management**: Update username, email, and upload profile pictures.
* **🛡️ Robust Security**: Protected routes, input validation, and secure session management.

---

## 🛠️ Tech Stack

### **Backend (Python/Flask)**
* **Framework**: Flask (Modularized with Blueprints)
* **Database**: SQLite with SQLAlchemy ORM
* **Authentication**: Flask-Login & Werkzeug Security
* **Reports**: `xhtml2pdf` (PDF) & `csv` module (Excel)

### **Frontend (React + Vite)**
* **Framework**: React.js (Vite)
* **Styling**: Bootstrap 5 & Custom CSS
* **Charts**: Chart.js & React-Chartjs-2
* **HTTP Client**: Axios

---

## ⚙️ Getting Started

Follow these steps to run the project locally on your machine.

### Prerequisites
* Node.js & npm installed
* Python 3.x installed

### 1️⃣ Backend Setup (Flask)

1.  **Clone the repository**
    ```bash
    git clone [https://github.com/your-username/smart-finance-manager.git](https://github.com/your-username/smart-finance-manager.git)
    cd smart-finance-manager
    ```

2.  **Create a virtual environment**
    ```bash
    python -m venv venv
    # Windows
    venv\Scripts\activate
    # Mac/Linux
    source venv/bin/activate
    ```

3.  **Install dependencies**
    ```bash
    pip install flask flask-sqlalchemy flask-login flask-cors xhtml2pdf python-dotenv pillow
    ```

4.  **Configure Environment Variables**
    Create a `.env` file in the root directory and add a secret key:
    ```env
    SECRET_KEY=your_secure_random_hex_key
    ```

5.  **Run the Server**
    ```bash
    python app.py
    ```
    *The backend will start at `http://localhost:5000`*

### 2️⃣ Frontend Setup (React)

1.  **Navigate to the frontend folder**
    ```bash
    cd finance-frontend
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Run the Development Server**
    ```bash
    npm run dev
    ```
    *The frontend will start at `http://localhost:5173`*

---

## 📸 Screenshots

| Login Page | Dashboard |
|:---:|:---:|
| ![Login](https://via.placeholder.com/400x300?text=Login+Page) | ![Dashboard](https://via.placeholder.com/400x300?text=Dashboard+View) |

*(You can upload your screenshots to the repo and link them here)*

---

## 🤝 Contributing

Contributions are welcome! If you have suggestions for how to make this better, please fork the repo and create a pull request.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/your-username">Your Name</a>
</p>