# KitBridge – Multi-Institution Sports Equipment Borrowing and Return Management System

## 1. Project Overview

KitBridge is a MERN stack web application designed to simplify sports equipment borrowing and return management across multiple educational institutions.

The platform connects students, Sports Managers, and Institution Administrators through a centralized system where students can browse available sports equipment, submit borrowing requests, and track their borrowing history.

Sports Managers can manage equipment inventory, approve requests, issue equipment, record returns, and monitor overdue items. Institution Administrators can manage institution-level users and monitor their institution's activities.

The application maintains institution-based data separation so that users and equipment records belong to their respective institutions.

## 2. Features and Functionality

### Student Module
- Student registration and login.
- Select an institution during registration.
- Browse available sports equipment.
- Submit equipment borrowing requests.
- Track pending and approved requests.
- View borrowing and return history.
- View notifications and overdue information.

### Sports Manager Module
- Manage sports equipment inventory.
- Add and update equipment records.
- View student borrowing requests.
- Approve or reject borrowing requests.
- Issue approved equipment to students.
- Record equipment returns.
- Monitor overdue equipment.
- Access relevant history and reports.

### Institution Administrator Module
- Manage institution-level users.
- Create Sports Manager accounts for the institution.
- Monitor institution-related activities.
- Access institution-level reports and information.

### General Application Features
- JWT-based authentication.
- Role-based access control.
- Institution-level data isolation.
- Password hashing.
- Input validation and error handling.
- Inventory management.
- Borrowing and return tracking.
- Notifications and history management.

## 3. Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML, CSS |
| Frontend tooling | Vite |
| Routing | React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password security | bcryptjs |
| API communication | Fetch API |
| Development tools | VS Code, Git, GitHub |
| AI assistance | CodeZero, GitHub Copilot |

## 4. System Architecture

KitBridge follows a client-server architecture.

### Frontend
The React frontend provides role-specific interfaces for students, Sports Managers, and Institution Administrators. It communicates with the backend through HTTP API requests.

### Backend
The Node.js and Express.js backend handles API requests, authentication, authorization, validation, business logic, and database operations.

### Database
MongoDB stores application data, including users, institutions, equipment, borrowing requests, transactions, returns, and notifications.

### Architecture Diagram

```text
                 React Frontend
                       |
                       |
                 HTTP API Requests
                       |
                       v
              Node.js + Express
                       |
             ---------------------
             |         |         |
             v         v         v
       Authentication  Role   Controllers
         Middleware   Checks      |
                                  |
                                  v
                             Mongoose ODM
                                  |
                                  v
                               MongoDB
```

## 5. Installation and Setup

### Prerequisites

Install the following before running the application:

- Node.js
- npm
- MongoDB Atlas account or a MongoDB instance
- Git
- Visual Studio Code (recommended)

### Clone the Repository

```bash
git clone https://github.com/rakshith05RM/KitBridge.git
cd KitBridge
```

### Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory.

Add the following configuration:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Replace the placeholder values with your own configuration. Never commit your actual `.env` file or database credentials.


### Institution Setup

KitBridge includes a setup script to create the initial 10 institutions and their Institution Administrator accounts.

Add the following variable to the backend `.env` file:

```env
COLLEGE_ADMIN_PASSWORD=your_secure_admin_password
```

Use a secure password of at least 6 characters. This password is used for the initial Institution Administrator accounts created by the setup script.

After configuring the backend environment and connecting to MongoDB, run the following command from the `backend` directory:

```bash
node scripts/setupColleges.js
```

The script creates the initial institutions and their corresponding administrator accounts. Institution Administrators can subsequently sign in using their institution-specific email addresses and the configured initial password.

**Note:** Run this script only when performing the initial database setup. It also contains legacy institution cleanup logic, so review its behavior before running it against an existing database.


### Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

## 6. Running the Application

### Start the Backend

From the backend directory:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

### Start the Frontend

From the frontend directory:

```bash
npm run dev
```

The Vite development server normally runs on:

```text
http://localhost:5173
```

Open the frontend URL in your browser to access KitBridge.

## 7. Application Screenshots and Demonstration

The following screenshots demonstrate the main interfaces and workflows of KitBridge.

### 7.1 Login Page

The login page allows registered users to securely access the application.

![KitBridge Login Page](screenshots/Login.png)

### 7.2 Student Registration Page

Students can create an account and select their institution during registration.

![KitBridge Registration Page](screenshots/Register.png)

### 7.3 Student Dashboard

The student dashboard provides access to equipment browsing, borrowing requests, and personal activity.

![KitBridge Student Dashboard](screenshots/Student%20Dashboard.png)

### 7.4 Borrow Request Page

Students can submit requests to borrow available sports equipment.

![KitBridge Borrow Request Page](screenshots/Borrow%20Request%20Page.png)

### 7.5 Sports Manager Dashboard

Sports Managers can manage equipment and oversee borrowing and return activities.

![KitBridge Sports Manager Dashboard](screenshots/Sports%20Manager%20Dashboard.png)

### 7.6 Issue Equipment Page

Sports Managers can issue approved equipment and manage the equipment handover process.

![KitBridge Issue Equipment Page](screenshots/Issue%20Equiment%20Page.png)

### 7.7 Institution Administrator Page

Institution Administrators can manage institution-level users and access administrative functionality.

![KitBridge Institution Administrator Page](screenshots/Institution%20Admin%20page.png)

## 8. AI-Assisted Development Experience

AI-assisted development tools were used during the development of KitBridge.

### GitHub Copilot

GitHub Copilot was used to assist with frontend UI design and styling improvements.

Its assistance included:
- Improving the login and registration page design.
- Refining application layout and navigation.
- Improving CSS styling and visual consistency.
- Supporting frontend component design.

The generated changes were reviewed, and the frontend production build was checked.

### CodeZero

Frigga Labs' CodeZero VS Code extension was used during application development for planning and implementing major application features.

CodeZero assisted with authentication, authorization, institution management, equipment and inventory operations, borrowing workflows, and frontend implementation.

The developer reviewed the implementation, tested application workflows, and remained responsible for the final code and verification.

## 9. CodeZero Development Activities

The following four activities are documented using the actual CodeZero task records maintained in the project's `.code0` directory.

### Activity 1 – Authentication and Authorization

**Objective:** Implement secure authentication and role-based access control.

**CodeZero assistance:**
- Created JWT authentication middleware.
- Implemented role authorization middleware.
- Added registration and login controllers.
- Created authentication routes.
- Integrated authentication routes with the Express server.

**Independent verification:**
- Reviewed the authentication implementation.
- Tested user registration and login.
- Tested JWT authentication.
- Checked role restrictions and validation.

**Outcome:** Authentication and role-based authorization functionality implemented.

### Activity 2 – Institution Management and Data Isolation

**Objective:** Support multiple educational institutions within one application.

**CodeZero assistance:**
- Created the Institution model.
- Implemented institution APIs.
- Linked users with their respective institutions.
- Implemented institution-scoped user management.
- Supported institution-level access restrictions.

**Independent verification:**
- Exercised institution setup workflows.
- Checked account creation for different institutions.
- Tested institution-related application workflows.

**Outcome:** Institution-based user and data management implemented.

### Activity 3 – Equipment and Inventory Management

**Objective:** Manage sports equipment and maintain inventory records.

**CodeZero assistance:**
- Created the Equipment model and APIs.
- Implemented inventory utility functionality.
- Added equipment issue functionality.
- Supported inventory-related operations.

**Independent verification:**
- Tested equipment management workflows.
- Checked equipment issue operations.
- Exercised inventory-related application functionality.

**Outcome:** Equipment and inventory management functionality implemented.

### Activity 4 – Borrowing, Returns and Frontend Modules

**Objective:** Implement the equipment borrowing and return workflow.

**CodeZero assistance:**
- Implemented borrowing request and approval APIs.
- Added equipment return and overdue management.
- Implemented history and notification functionality.
- Developed role-specific dashboards.
- Built student, Sports Manager, and Institution Administrator frontend pages.

**Independent verification:**
- Exercised student borrowing workflows.
- Checked Sports Manager approval and issue workflows.
- Tested return-related workflows.
- Reviewed role-specific application pages.

**Outcome:** Core multi-role borrowing and return management functionality implemented.

### Developer Responsibility

CodeZero was used as a development assistant. The developer remained responsible for reviewing generated code, understanding implementation decisions, checking application behavior, testing workflows, and maintaining the final project.

## 10. Testing and Verification

The application was checked through development-time verification and workflow testing.

Testing areas included:

- Student registration and login.
- JWT authentication.
- Role-based access restrictions.
- Institution-level data separation.
- Sports Manager account creation.
- Equipment management.
- Borrow request and approval workflows.
- Equipment issue operations.
- Return management.
- History and notifications.
- Frontend production build.
- Backend server syntax verification.

### Frontend Build Verification

```bash
cd frontend
npm run build
```

### Backend Syntax Verification

```bash
cd backend
node --check server.js
```

Both checks completed successfully during the development verification process.

## 11. Known Limitations and Future Improvements

- A separate Main Admin web dashboard for creating and managing institutions is not currently implemented.
- New institution setup currently uses a trusted backend setup script.
- The application has been developed and tested in a local environment.
- Production deployment and hosting are outside the current implementation.
- Additional automated test coverage can be introduced for more comprehensive regression testing.

## 12. GitHub Repository

**Project:** KitBridge – Multi-Institution Sports Equipment Borrowing and Return Management System

**Repository:** [KitBridge on GitHub](https://github.com/rakshith05RM/KitBridge)

The repository contains the application source code, backend and frontend implementation, screenshots, and development documentation.

## 13. Conclusion

KitBridge provides a centralized solution for managing sports equipment borrowing and returns across multiple educational institutions.

By providing separate interfaces for students, Sports Managers, and Institution Administrators, the application simplifies equipment requests, approvals, inventory management, issue and return tracking, and institution-level administration.

The project demonstrates the practical application of MongoDB, Express.js, React, and Node.js in developing a multi-role, multi-institution management system.