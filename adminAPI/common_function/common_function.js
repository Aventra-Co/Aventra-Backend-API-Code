require('dotenv').config();



const connection = require("../connection/db");



module.exports = {



    //===================== user analytics report ===============================

    async getUserAnalyticalReports(type, current_year, current_month, get_by_type) {



        console.log("current_month:", current_month);



        return new Promise((resolve, reject) => {

            let where = '';



            if (type === 'monthly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year} AND MONTH(createtime) = ${current_month}`;

                }

            } else if (type === 'yearly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year}`;

                }

            }



            const query = `SELECT user_id FROM user_master WHERE profile_complete = 1 AND delete_flag = 0 AND user_type = 1 ${where} ORDER BY user_id DESC`;



            connection.query(query, (error, rows) => {

                if (error) {

                    console.log('database user get all error:', error);

                    return reject(error);

                }



                const user_arr = rows.length > 0 ? rows.length : 0;

                resolve(user_arr);

            });

        });



    },



    //===================== owner analytics report ===============================

    async getOwnerAnalyticalReports(type, current_year, current_month, get_by_type) {



        console.log("current_month:", current_month);



        return new Promise((resolve, reject) => {

            let where = '';



            if (type === 'monthly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year} AND MONTH(createtime) = ${current_month}`;

                }

            } else if (type === 'yearly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year}`;

                }

            }



            const query = `SELECT user_id FROM user_master WHERE profile_complete = 1 AND delete_flag = 0 AND user_type = 3 ${where} ORDER BY user_id DESC`;



            connection.query(query, (error, rows) => {

                if (error) {

                    console.log('database user get all error:', error);

                    return reject(error);

                }



                const user_arr = rows.length > 0 ? rows.length : 0;

                resolve(user_arr);

            });

        });



    },



    //===================== trip analytics report ===============================

    async getTripAnalyticalReports(type, current_year, current_month, get_by_type) {



        console.log("current_month:", current_month);



        return new Promise((resolve, reject) => {

            let where = '';



            if (type === 'monthly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year} AND MONTH(createtime) = ${current_month}`;

                }

            } else if (type === 'yearly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year}`;

                }

            }



            const query = `SELECT trip_id FROM trip_master WHERE delete_flag = 0 ${where} ORDER BY trip_id DESC`;



            connection.query(query, (error, rows) => {

                if (error) {

                    console.log('database user get all error:', error);

                    return reject(error);

                }



                const user_arr = rows.length > 0 ? rows.length : 0;

                resolve(user_arr);

            });

        });



    },



    //===================== Staff analytics report ===============================

    async getStaffAnalyticalReports(type, current_year, current_month, get_by_type) {



        console.log("current_month:", current_month);



        return new Promise((resolve, reject) => {

            let where = '';



            if (type === 'monthly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year} AND MONTH(createtime) = ${current_month}`;

                }

            } else if (type === 'yearly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(createtime) = ${current_year}`;

                }

            }



            const query = `SELECT user_id FROM user_master WHERE  delete_flag = 0 AND user_type = 2 ${where} ORDER BY user_id DESC`;



            connection.query(query, (error, rows) => {

                if (error) {

                    console.log('database user get all error:', error);

                    return reject(error);

                }



                const user_arr = rows.length > 0 ? rows.length : 0;

                resolve(user_arr);

            });

        });



    },
    async getEarningAnalyticalReportsFunction(type, current_year, current_month, get_by_type) {


        return new Promise((resolve, reject) => {

            let where = '';

            if (type === 'monthly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(tbm.createtime) = ${current_year} AND MONTH(tbm.createtime) = ${current_month}`;

                }

            } else if (type === 'yearly') {

                if (get_by_type === 'All') {

                    where = `AND YEAR(tbm.createtime) = ${current_year}`;

                }

            }


            const query = `SELECT tbm.trip_booking_id, tbm.trip_id, tbm.hours, tbm.transaction_id, 
                tbm.createtime, um.name, tm.random_id, tm.trip_name_english, tm.price_per_hour, SUM(tbm.total_amount) as earning_count
                FROM trip_booking_master tbm 
                JOIN user_master um ON tbm.user_id = um.user_id 
                JOIN trip_master tm ON tm.trip_id = tbm.trip_id 
                WHERE tbm.delete_flag = 0  ${where} ORDER BY tbm.trip_booking_id DESC`;

            connection.query(query, (error, rows) => {

                if (error) {

                    console.log('database user get all error:', error);

                    return reject(error);

                }



                const user_arr = rows.length > 0 ? rows[0].earning_count : 0;

                resolve(user_arr);

            });

        });



    },





}