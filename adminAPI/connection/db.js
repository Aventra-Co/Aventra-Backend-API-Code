const mysql = require('mysql');

const dbConfig = require('./config'); 



const connection = mysql.createConnection(dbConfig); 

connection.connect((err) => {

  if (err) {

    console.error('Database connection error:', err);

    return;

  }

  console.log('Database connected!');

});



module.exports = connection;
