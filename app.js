const express = require('express');
const path = require('path');

const DbConnection = require('./app/config/dbConfig');
const indexRoute = require('./app/routes/indexRoute');

const port = 4000;

const app = express();

DbConnection();

app.set('view engine','ejs');
app.set('views','views');

app.use(express.json());

app.use(express.urlencoded({ extended: false }));

app.use(express.static(path.join(__dirname,'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(indexRoute);

app.listen(port, (err) => {
    if (err) {
        console.log('Server got crashed');
    }
    else {
        console.log('Server is running on port', port);
    }
})