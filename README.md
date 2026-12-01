# PelikuLingap

A cinema management and online booking system for independent theaters. It has a customer site, cashier and usher stations, and an admin panel.

## What you need

Node.js, MySQL with MySQL Workbench, and Git.

## 1 Get the project

    git clone https://github.com/vimdeguzman2006/PelikuLingap.git
    cd PelikuLingap

## 2 Set up the database

Open MySQL Workbench. Choose Server, then Data Import, then Import from Self-Contained File. Pick the file database/pelikulingap.sql and start the import. It creates the database called pelikulingap_db with sample data.

## 3 Start the backend

    cd backend
    npm install

Copy the file .env.example to a new file named .env and fill in your own MySQL password and a secret key. Then run the server.

    npm run dev

## 4 Start the frontend

Open a second terminal.

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 in your browser.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Superadmin | superadmin@pelikulingap.com | Vimark@2006 |
| Admin | admin@pelikulingap.com | TaylorSwift@13 |
| Counter cashier | cashier@pelikulingap.com | TaylorSwift@13 |
| Snack bar cashier | snackbar1@pelikulingap.com | TaylorSwift@13 |
| Usher | usher1@pelikulingap.com | TaylorSwift@13 |
| Customer | lizholmes@outlook.com | Theranos@15 |

## About email

Booking emails and password reset codes are sent through Gmail when MAIL_USER and MAIL_PASS are filled in. If they are left empty, the system prints the emails in the backend terminal instead, so everything still works.