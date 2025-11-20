const crypto = require("crypto");

const connection = require("../connection/db");



async function hashPassword(password) {
  const hash = crypto.createHash('md5');
  hash.update(password);
  return hash.digest('hex');
}



const formatDate = (dateString) => {

  const date = new Date(dateString);



  const options = {

    day: "2-digit",



    month: "2-digit",



    year: "2-digit",



    hour: "2-digit",



    minute: "2-digit",



    hour12: true,

  };



  // Format the date in the 'DD-MM-YYYY HH:MM AM/PM' format



  const formattedDate = date

    .toLocaleString("en-GB", options)

    .replace(/\//g, "-");



  return formattedDate;

};



function getTotalJoinMembersCount(ride_id, callback) {

  const getSql = `

    SELECT 

      COUNT(ride_id) AS total_members_count 

    FROM 

      ride_join_master 

    WHERE 

      ride_id = ? 

      AND delete_flag = 0`;



  connection.query(getSql, [ride_id], (error, results) => {

    if (error) {

      console.error('Database Error:', error);

      callback(error, null);

      return;

    }



    // Extract the total_members_count from the result

    const total_members_count = results.length > 0 ? results[0].total_members_count : 0;



    callback(null, total_members_count);

  });

}

function generateRandomTripId() {
  return Math.floor(100000000 + Math.random() * 900000000); // Generates a 10-digit random number
}



// function generateRandomTripId(){
//   return Math.floor(1000000000 + Math.random() * 9000000000);
// }





module.exports = {hashPassword, formatDate, getTotalJoinMembersCount, generateRandomTripId}