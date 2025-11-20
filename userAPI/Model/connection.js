var mysql = require("mysql");

var connection = mysql.createConnection({
  host: "localhost",
  user: "d4874_my_boat",
  password: "Br4V-yE3^6UO=k;)",
  database: "d4874_my_boat",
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
