const crypto = require('crypto');

const connection = require('../Model/connection');

const moment = require('moment');

const languageMessage = require('../Controller/languageMessage');
// const { encode } = require('base64');
const jwtDecode = require('jwt-decode');


async function hashPassword(password) {

    const hash = crypto.createHash('md5');



    hash.update(password);



    return hash.digest('hex');

}



async function generateOTP(limit) {

    var digits = '0123456789';

    let OTP = '';

    for (let i = 0; i < limit; i++) {

        OTP += digits[Math.floor(Math.random() * 10)];

    }

    return OTP;

}





async function getUserData(userId) {

    const query =

        'SELECT `user_id`, `login_type`, `login_type_first`, `user_type`, `email`, `password`, `f_name`, `l_name`, `name`, `dob`, `role_id`, `age`, `phone_code`, `mobile`, `otp`, `otp_verify`, `image`, `gender`, `country_id`, `city_id`, `address`, `latitude`, `longitude`, `zipcode`, `bio`, `user_verify`, `active_flag`, `approve_flag`, `profile_complete`, `signup_steps`, `language_id`, `facebook_id`, `google_id`, `twitter_id`, `instagram_id`, `apple_id`, `location_status`, `notification_status`, `delete_flag`, `delete_reason`, `createtime`, `updatetime`, `mysqltime`, `signup_step`, `notification_send_status`, `view_home`, `manage_home`, `view_my_add`, `manage_my_add`, `chat`, `view_unavailability`, `manage_unavailability`, `view_my_wallet`, `view_history` FROM `user_master` WHERE user_id = ? and delete_flag=0';



    // eslint-disable-next-line no-useless-catch

    try {

        const results = await new Promise((resolve, reject) => {

            connection.query(query, [userId], (error, results) => {

                if (error) {

                    reject(error);

                } else {

                    resolve(results);

                }

            });

        });

        // let role_data = 'NA'; 

        // if (results[0].role_id) {

        //      role_data = await new Promise((resolve, reject) => {

        //         let fetchRole = "SELECT role_english,role_arabic, role_french,role_italian, role_korean FROM role_master WHERE role_id = ? AND delete_flag = 0";

        //         connection.query(fetchRole, [results[0].role_id], (error, results) => {

        //             if (error) {

        //                 reject(error);

        //             } else {

        //                 resolve(results);

        //             }

        //         });

        //     })

        // }



        if (results.length > 0) {

            const userData = results[0];

            const userDataArray = {

                user_id: userData.user_id,

                login_type: userData.login_type,

                login_type_first: userData.login_type_first,

                user_type: userData.user_type,

                email: userData.email,

                name: userData.name,

                f_name: userData.f_name,

                l_name: userData.l_name,

                dob: moment(userData.dob).format("DD-MM-YYYY"),

                // dob: userData.dob,

                age: userData.age,

                country: userData.country_id,

                city: userData.city_id,

                city_name: userData.city_id > 0 ? await getCityName(userData.city_id) : 'NA',
                country: userData.country_id > 0 ? await getCountryName(userData.country_id) : 'NA',

                mobile: userData.mobile,

                otp: userData.otp,

                otp_verify: userData.otp_verify,

                image: userData.image,

                gender: userData.gender,

                address: userData.address,

                // city: userData.city,

                // country: userData.country,

                latitude: userData.latitude,

                longitude: userData.longitude,

                zipcode: userData.zipcode,

                active_flag: userData.active_flag,

                approve_flag: userData.approve_flag,

                profile_complete: userData.profile_complete,

                instagram_id: userData.instagram_id,

                // language_id: userData.language_id,

                // facebook_id: userData.facebook_id,

                google_id: userData.google_id,

                apple_id: userData.apple_id,

                // notification_status: userData.notification_status,

                delete_reason: userData.delete_reason,

                createtime: userData.createtime,

                updatetime: userData.updatetime,

                bio: userData.bio,

                view_home: userData.view_home,

                manage_home: userData.manage_home,

                view_my_add: userData.view_my_add,

                manage_my_add: userData.manage_my_add,

                chat: userData.chat,

                view_unavailability: userData.view_unavailability,

                manage_unavailability: userData.manage_unavailability,

                view_my_wallet: userData.view_my_wallet,

                view_history: userData.view_history,

                // role: role_data != 'NA' ? [role_data[0].role_english, role_data[0].role_arabic, role_data[0].role_french, role_data[0].role_italian, role_data[0].role_korean] : 'NA'

                // signup_step: userData.signup_step

            };

            return userDataArray;

        } else {

            return null;

        }

    } catch (error) {

        throw error;

    }

}

async function getUserDataWithoutCity(userId) {

    const query =

        'SELECT `user_id`, `login_type`, `login_type_first`, `user_type`, `email`, `password`, `f_name`, `l_name`, `name`, `dob`, `role_id`, `age`, `phone_code`, `mobile`, `otp`, `otp_verify`, `image`, `gender`, `country_id`, `city_id`, `address`, `latitude`, `longitude`, `zipcode`, `bio`, `user_verify`, `active_flag`, `approve_flag`, `profile_complete`, `signup_steps`, `language_id`, `facebook_id`, `google_id`, `twitter_id`, `instagram_id`, `apple_id`, `location_status`, `notification_status`, `delete_flag`, `delete_reason`, `createtime`, `updatetime`, `mysqltime`, `signup_step`, `notification_send_status`, `view_home`, `manage_home`, `view_my_add`, `manage_my_add`, `chat`, `view_unavailability`, `manage_unavailability`, `view_my_wallet`, `view_history` FROM `user_master` WHERE user_id = ? and delete_flag=0';



    // eslint-disable-next-line no-useless-catch

    try {

        const results = await new Promise((resolve, reject) => {

            connection.query(query, [userId], (error, results) => {

                if (error) {

                    reject(error);

                } else {

                    resolve(results);

                }

            });

        });

        // let role_data = 'NA'; 

        // if (results[0].role_id) {

        //      role_data = await new Promise((resolve, reject) => {

        //         let fetchRole = "SELECT role_english,role_arabic, role_french,role_italian, role_korean FROM role_master WHERE role_id = ? AND delete_flag = 0";

        //         connection.query(fetchRole, [results[0].role_id], (error, results) => {

        //             if (error) {

        //                 reject(error);

        //             } else {

        //                 resolve(results);

        //             }

        //         });

        //     })

        // }



        if (results.length > 0) {

            const userData = results[0];

            const userDataArray = {

                user_id: userData.user_id,

                login_type: userData.login_type,

                login_type_first: userData.login_type_first,

                user_type: userData.user_type,

                email: userData.email,

                name: userData.name,

                f_name: userData.f_name,

                l_name: userData.l_name,

                dob: moment(userData.dob).format("DD-MM-YYYY"),

                // dob: userData.dob,

                age: userData.age,

                country: userData.country_id,

                city: userData.city_id,

                // city_name: userData.city_id > 0 ? await getCityName(userData.city_id) : 'NA',
                // country: userData.country_id > 0 ? await getCountryName(userData.country_id) : 'NA',

                mobile: userData.mobile,

                otp: userData.otp,

                otp_verify: userData.otp_verify,

                image: userData.image,

                gender: userData.gender,

                address: userData.address,

                // city: userData.city,

                // country: userData.country,

                latitude: userData.latitude,

                longitude: userData.longitude,

                zipcode: userData.zipcode,

                active_flag: userData.active_flag,

                approve_flag: userData.approve_flag,

                profile_complete: userData.profile_complete,

                instagram_id: userData.instagram_id,

                // language_id: userData.language_id,

                // facebook_id: userData.facebook_id,

                google_id: userData.google_id,

                apple_id: userData.apple_id,

                // notification_status: userData.notification_status,

                delete_reason: userData.delete_reason,

                createtime: userData.createtime,

                updatetime: userData.updatetime,

                bio: userData.bio,

                view_home: userData.view_home,

                manage_home: userData.manage_home,

                view_my_add: userData.view_my_add,

                manage_my_add: userData.manage_my_add,

                chat: userData.chat,

                view_unavailability: userData.view_unavailability,

                manage_unavailability: userData.manage_unavailability,

                view_my_wallet: userData.view_my_wallet,

                view_history: userData.view_history,

                // role: role_data != 'NA' ? [role_data[0].role_english, role_data[0].role_arabic, role_data[0].role_french, role_data[0].role_italian, role_data[0].role_korean] : 'NA'

                // signup_step: userData.signup_step

            };

            return userDataArray;

        } else {

            return null;

        }

    } catch (error) {

        throw error;

    }

}





async function getCountryName(country_id) {
    return new Promise((resolve, reject) => {
        const sql = `SELECT country_id, country_name FROM country_master WHERE country_id = ? AND delete_flag = 0`;

        connection.query(sql, [country_id], (err, results) => {
            if (err) return reject(err);
            if (results && results.length > 0) {
                resolve({ country_id: results[0].country_id, country_name: results[0].country_name });
            } else {
                resolve("NA");
            }
        });
    });
}


async function getCityName(city_id) {
    return new Promise((resolve, reject) => {
        const sql = `SELECT city_id, city_name FROM city_master WHERE city_id = ? AND delete_flag = 0`;
        connection.query(sql, [city_id], (err, results) => {
            if (err) return reject(err);
            if (results && results.length > 0) {
                resolve({ city_id: results[0].city_id, city_name: results[0].city_name });
            } else {
                resolve("NA");
            }
        });
    });
}


function fetchUserData(userId, callback) {



    const query = "SELECT * FROM user_master WHERE user_id = ? ";







    connection.query(query, [userId], async (error, results) => {



        if (error) {



            callback(error, null);



            return;



        }



        if (results.length > 0) {



            const userData = results[0];



            let dob_new = formatDate(userData.dob);



            const formatted_dob = moment(dob_new).format('MM/DD/YYYY');



            const age = moment().diff(dob_new, 'years');



            const userDataArray = {







                user_id: userData.user_id,



                user_type: userData.user_type,



                user_type_lable: "0=admin,1= user",



                login_type: userData.login_type,



                login_type_lable: "0=app, 1=google, 2=apple",



                email: userData.email,



                f_name: userData.f_name,



                l_name: userData.l_name,



                name: userData.name,



                // dob: dob_new,

                dob: moment(userData.dob).format("DD-MM-YYYY"),

                dob_new: dob_new,




                formatted_dob: formatted_dob,



                age: age,



                phone_code: userData.phone_code,



                mobile: userData.mobile,



                otp: userData.otp,



                otp_verify: userData.otp_verify,



                image: userData.image,



                bio: userData.bio,



                bio_type: userData.bio_type,



                zipcode: userData.zipcode,



                bio_type_lable: "0 for text, 1 for audio	",



                gender_lable: '1=men,2=women,3=other',



                gender: userData.gender,



                language_id: userData.language_id,



                language_id_lable: "0 - English,1 - Arabic,2 - french",



                address: userData.address,



                latitude: userData.latitude,



                longitude: userData.longitude,



                active_flag: userData.active_flag,



                approve_flag: userData.approve_flag,



                profile_complete: userData.profile_complete,



                language_id: userData.language_id,



                facebook_id: userData.facebook_id,



                google_id: userData.google_id,



                apple_id: userData.apple_id,



                notification_status: userData.notification_status,



                delete_reason: userData.delete_reason,



                createtime: userData.createtime,



                updatetime: userData.updatetime,







            };



            callback(null, userDataArray);



        } else {



            callback(null, null);



        }



    });



}













function DeviceTokenStore_1_Signal(user_id, device_type, player_id, callback) {



    const inserttime = new Date().toISOString().slice(0, 19).replace('T', ' ');



    // Check if player_id exists

    connection.query('SELECT player_id FROM user_notification WHERE player_id = ?', [player_id], function (error, results, fields) {

        if (error) throw error;



        if (results.length > 0) {



            connection.query('DELETE FROM user_notification WHERE player_id = ? OR user_id = ?', [player_id, user_id], function (error, results, fields) {

                if (error) throw error;



                if (results.affectedRows <= 0) {



                    connection.query('DELETE FROM user_notification WHERE player_id = ? OR user_id = ?', [player_id, user_id], function (error, results, fields) {

                        if (error) throw error;



                        if (results.affectedRows <= 0) {

                            callback("no");

                        } else {

                            // Insert new record

                            connection.query('INSERT INTO user_notification (user_id, device_type, player_id, inserttime) VALUES (?, ?, ?, ?)', [user_id, device_type, player_id, inserttime], function (error, results, fields) {

                                if (error) throw error;



                                if (results.affectedRows > 0) {

                                    callback("yes");

                                } else {

                                    callback("no");

                                }

                            });

                        }

                    });

                } else {

                    // Insert new record

                    connection.query('INSERT INTO user_notification (user_id, device_type, player_id, inserttime) VALUES (?, ?, ?, ?)', [user_id, device_type, player_id, inserttime], function (error, results, fields) {

                        if (error) throw error;



                        if (results.affectedRows > 0) {

                            callback("yes");

                        } else {

                            callback("no");

                        }

                    });

                }

            });

        } else {

            // Check if user_id exists

            connection.query('SELECT user_id FROM user_notification WHERE user_id = ?', [user_id], function (error, results, fields) {

                if (error) throw error;



                if (results.length > 0) {

                    // Delete all records of this user_id

                    connection.query('DELETE FROM user_notification WHERE user_id = ?', [user_id], function (error, results, fields) {

                        if (error) throw error;



                        if (results.affectedRows <= 0) {

                            // 2nd attempt to delete

                            connection.query('DELETE FROM user_notification WHERE user_id = ?', [user_id], function (error, results, fields) {

                                if (error) throw error;



                                if (results.affectedRows <= 0) {

                                    callback("no");

                                } else {

                                    // Insert new record

                                    connection.query('INSERT INTO user_notification (user_id, device_type, player_id, inserttime) VALUES (?, ?, ?, ?)', [user_id, device_type, player_id, inserttime], function (error, results, fields) {

                                        if (error) throw error;



                                        if (results.affectedRows > 0) {

                                            callback("yes");

                                        } else {

                                            callback("no");

                                        }

                                    });

                                }

                            });

                        } else {

                            // Insert new record

                            connection.query('INSERT INTO user_notification (user_id, device_type, player_id, inserttime) VALUES (?, ?, ?, ?)', [user_id, device_type, player_id, inserttime], function (error, results, fields) {

                                if (error) throw error;



                                if (results.affectedRows > 0) {

                                    callback("yes");

                                } else {

                                    callback("no");

                                }

                            });

                        }

                    });

                } else {

                    // Insert new record

                    connection.query('INSERT INTO user_notification (user_id, device_type, player_id, inserttime) VALUES (?, ?, ?, ?)', [user_id, device_type, player_id, inserttime], function (error, results, fields) {

                        if (error) throw error;



                        if (results.affectedRows > 0) {

                            callback("yes");

                        } else {

                            callback("no");

                        }

                    });

                }

            });

        }

    });

}




function getTripAverageAndTotalRating(trip_id) {
    return new Promise((resolve, reject) => {
        if (!trip_id) {
            return resolve({ success: false, msg: "Trip ID is required", data: null });
        }
        const query = `SELECT AVG(total_rating) AS average_rating FROM rating_review_master WHERE trip_id = ?`;
        connection.query(query, [trip_id], (error, results) => {
            if (error) {
                return reject({ success: false, msg: "Internal server error", error: error.message, data: null });
            }
            const result = results[0];
            resolve(parseFloat(result.average_rating || 0).toFixed(2))
        });
    });
}

// function getTripAverageAndTotalRating(trip_id) {
//     return new Promise((resolve, reject) => {
//         if (!trip_id) {
//             return resolve({
//                 success: false,
//                 msg: "Trip ID is required",
//                 data: null
//             });
//         }

//         const query = `
//             SELECT 
//                 AVG(total_rating) AS avg_total_rating,
//                 AVG(time) AS avg_time,
//                 AVG(clean) AS avg_clean,
//                 AVG(hospitality) AS avg_hospitality,
//                 AVG(captain) AS avg_captain
//             FROM rating_review_master
//             WHERE trip_id = ?
//         `;

//         connection.query(query, [trip_id], (error, results) => {
//             if (error) {
//                 return reject({
//                     success: false,
//                     msg: "Internal server error",
//                     error: error.message,
//                     data: null
//                 });
//             }

//             if (results.length === 0 || results[0].avg_total_rating === null) {
//                 return resolve("0.00")
//             }

//             const r = results[0];

//             // Calculate final average
//             const finalAverage =
//                 (r.avg_total_rating +
//                     r.avg_time +
//                     r.avg_clean +
//                     r.avg_hospitality +
//                     r.avg_captain) / 5;

//             return resolve(parseFloat(finalAverage).toFixed(2));
//         });
//     });
// }



async function getDestinationAvgRating(destination_id) {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT AVG(rm.total_rating) AS average_rating 
            FROM rating_review_master rm 
            JOIN trip_master tm ON rm.trip_id = tm.trip_id 
            WHERE tm.destination_id = ? AND rm.delete_flag = 0
        `;
        connection.query(query, [destination_id], (err, result) => {
            if (err) reject(err);
            else resolve(parseFloat(result[0].average_rating || 0).toFixed(2));
        });
    });
}



async function getTripRatings(trip_id) {
    return new Promise((resolve, reject) => {
        var sqlSelectDestination = "SELECT ROUND(AVG((IFNULL(clean, 0) + IFNULL(captain, 0) + IFNULL(hospitality, 0) + IFNULL(food, 0) + IFNULL(equipment, 0) + IFNULL(entertainment, 0)) / 6), 1) AS total_avg_rating, ROUND(AVG( (IFNULL(clean, 0) + IFNULL(captain, 0) + IFNULL(hospitality, 0) + IFNULL(food, 0) + IFNULL(equipment, 0) + IFNULL(entertainment, 0)) / 6 )) AS rating_index FROM rating_review_master WHERE delete_flag = 0 AND trip_id = ?";
        connection.query(sqlSelectDestination, [trip_id], async (error, resultRating) => {
            if (error) reject(error.message);
            return resolve(resultRating.length > 0 ? resultRating[0].total_avg_rating != null ? resultRating[0].total_avg_rating : "0.0" : "0.0")
        })
    })
}

async function getTripAddon(trip_id) {
    return new Promise((resolve, reject) => {
        var sqlSelect = "SELECT tam.trip_addon_id,am.icon_image, tam.addon_id, am.addon_name ,am.addon_name_arabic FROM trip_addon_master tam JOIN addon_master am ON tam.addon_id = am.addon_id WHERE tam.delete_flag = 0 AND tam.trip_id = ? Group By tam.addon_id ORDER BY tam.trip_addon_id DESC";
        connection.query(sqlSelect, [trip_id], (error, result) => {
            if (error) {
                return reject(error.message);
            }
            var addon_arr = [];
            if (result.length <= 0) {
                return resolve("NA")
            }
            if (result.length > 0) {
                for (var data of result) {
                    addon_arr.push({
                        trip_addon_id: data.trip_addon_id,
                        addon_id: data.addon_id,
                        addon_name: [data.addon_name, data.addon_name_arabic],
                        icon_image: data.icon_image,
                    })
                }
                return resolve(addon_arr.length > 0 ? addon_arr : "NA")
            }
        })
    })
}

// const getTripSlots = async (trip_id) => {
//     return new Promise((resolve, reject) => {
//         const sqlSelect = `
//             SELECT slot_id, trip_id, date, start_time, end_time, date_type 
//             FROM slot_master 
//             WHERE delete_flag = 0 AND trip_id = ?
//         `;

//         connection.query(sqlSelect, [trip_id], (error, result) => {
//             if (error) {
//                 return reject(error.message);
//             }

//             if (!result || result.length === 0) {
//                 return resolve("NA");
//             }

//             const slot_arr = result.map(data => ({
//                 slot_id: data.slot_id,
//                 trip_id: data.trip_id,
//                 start_time_formated: data.start_time,
//                 start_time: moment(data.start_time, "HH:mm:ss").format("hh:mm A"),
//                 end_time_formated: data.end_time,
//                 end_time: moment(data.end_time, "HH:mm:ss").format("hh:mm A"),
//                 date_type: data.date_type,
//                 date_type_label: "0 = all days, 1 = choose dates, 2 = weekend (Fri - Sat)",
//                 status: false
//             }));

//             return resolve(slot_arr);
//         });
//     });
// };

// const getFixedSlots = async (trip_id) => {
//     return new Promise((resolve, reject) => {
//         const sqlSelect = `
//             SELECT slot_id, trip_id, date, start_time, end_time, date_type 
//             FROM slot_master 
//             WHERE delete_flag = 0 AND trip_id = ?
//         `;

//         connection.query(sqlSelect, [trip_id], (error, result) => {
//             if (error) {
//                 return reject(error.message);
//             }

//             if (!result || result.length === 0) {
//                 return resolve("NA");
//             }

//             const slot_arr = result.map(data => ({
//                 slot_id: data.slot_id,
//                 trip_id: data.trip_id,
//                 start_time_formated: data.start_time,
//                 start_time: moment(data.start_time, "HH:mm:ss").format("hh:mm A"),
//                 end_time_formated: data.end_time,
//                 end_time: moment(data.end_time, "HH:mm:ss").format("hh:mm A"),
//                 date_type: data.date_type,
//                 date_type_label: "0 = all days, 1 = choose dates, 2 = weekend (Fri - Sat)",
//                 status: false
//             }));

//             return resolve(slot_arr);
//         });
//     });
// };

const getTripSlots = async (trip_id, advertisement_type = 0) => {
    return new Promise((resolve, reject) => {
        const sqlSelect = `
            SELECT sm.slot_id, sm.trip_id, sm.date, sm.start_time, sm.end_time, sm.date_type,
                   CASE 
                       WHEN tbsm.trip_booking_slots_id IS NOT NULL AND ? = 0 THEN true 
                       ELSE false 
                   END AS booking_status
            FROM slot_master sm
            LEFT JOIN trip_booking_slots_master tbsm 
                ON sm.slot_id = tbsm.slot_id 
                AND sm.trip_id = tbsm.trip_id 
                AND tbsm.delete_flag = 0
            WHERE sm.delete_flag = 0 AND sm.trip_id = ?
            GROUP BY sm.slot_id
        `;

        connection.query(sqlSelect, [advertisement_type, trip_id], (error, result) => {
            if (error) return reject(error.message);

            if (!result || result.length === 0) return resolve("NA");

            const slot_arr = result.map(data => ({
                slot_id: data.slot_id,
                trip_id: data.trip_id,
                start_time_formated: data.start_time,
                start_time: moment(data.start_time, "HH:mm:ss").format("hh:mm A"),
                end_time_formated: data.end_time,
                end_time: moment(data.end_time, "HH:mm:ss").format("hh:mm A"),
                date_type: data.date_type,
                date_type_label: "0 = all days, 1 = choose dates, 2 = weekend (Fri - Sat)",
                booking_status: !!data.booking_status
            }));

            return resolve(slot_arr);
        });
    });
};


const getFixedSlots = async (trip_id, advertisement_type = 0) => {
    return new Promise((resolve, reject) => {
        const sqlSelect = `
            SELECT fsm.slot_id, fsm.trip_id, fsm.date, fsm.start_time, fsm.end_time,
                   CASE 
                       WHEN tbsm.trip_booking_slots_id IS NOT NULL AND ? = 0 THEN true 
                       ELSE false 
                   END AS booking_status
            FROM slot_master fsm
            LEFT JOIN trip_booking_slots_master tbsm 
                ON fsm.slot_id = tbsm.slot_id 
                AND fsm.trip_id = tbsm.trip_id 
                AND tbsm.delete_flag = 0
            WHERE fsm.delete_flag = 0 AND fsm.trip_id = ?
            GROUP BY fsm.slot_id
        `;

        connection.query(sqlSelect, [advertisement_type, trip_id], (error, result) => {
            if (error) return reject(error.message);

            if (!result || result.length === 0) return resolve("NA");

            const slot_arr = result.map(data => ({
                slot_id: data.fixed_slot_id,
                trip_id: data.trip_id,
                start_time_formated: data.start_time,
                start_time: moment(data.start_time, "HH:mm:ss").format("hh:mm A"),
                end_time_formated: data.end_time,
                end_time: moment(data.end_time, "HH:mm:ss").format("hh:mm A"),
                date: data.date,
                booking_status: !!data.booking_status
            }));

            return resolve(slot_arr);
        });
    });
};




const encode = (id) => {
    return Buffer.from(String(id)).toString('base64');
};
const getTripFixedSlots = async (trip_id, from_time, trip_date) => {
    return new Promise((resolve, reject) => {
        var id = 1;
        var slot_arr = [{
            slot_id: encode("1"),
            trip_id: trip_id,
            start_time_formated: from_time,
            start_time: moment(from_time, "HH:mm:ss").format("hh:mm A"),
            end_time_formated: data.end_time,
            end_time: moment(from_time, "HH:mm:ss").format("hh:mm A"),
            date_type: trip_date,
            date_type_label: "0 = all days, 1 = choose dates, 2 = weekend (Fri - Sat)",
            status: false
        }]
        return resolve(slot_arr);
    });
};



module.exports = { hashPassword, generateOTP, getUserData, DeviceTokenStore_1_Signal, getTripAverageAndTotalRating, getDestinationAvgRating, getTripRatings, getTripAddon, getTripSlots, getFixedSlots, getTripFixedSlots, getUserDataWithoutCity };

