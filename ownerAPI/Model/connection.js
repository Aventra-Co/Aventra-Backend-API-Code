var mysql = require("mysql");



var connection = mysql.createConnection({

  host: "localhost",

  user: "d4874_temp",

  password: "Bo3rQ-Q)7pk_vrTY",

  database: "d4874_temp",
  charset: "utf8mb4"

});



connection.connect((err) => {



  if (err) {

    console.log("error in connection database...!!", err);

  }



  else {

    console.log("database Connected successfully..!!");

  }



});



module.exports = connection;

