const crypto = require('crypto');
const connection = require('../Model/connection');
const moment = require('moment');
const languageMessage = require('../Controller/languageMessage');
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
    // const query =
    //     'SELECT `user_id`, `login_type`, `login_type_first`, `user_type`, `email`, `password`, `f_name`, `l_name`, `name`, `dob`, `role_id`, `age`, `phone_code`, `mobile`, `otp`, `otp_verify`, `image`, `gender`, `country_id`, `city_id`, `address`, `latitude`, `longitude`, `zipcode`, `bio`, `user_verify`, `active_flag`, `approve_flag`, `profile_complete`, `signup_steps`, `language_id`, `facebook_id`, `google_id`, `twitter_id`, `instagram_id`, `apple_id`, `location_status`, `notification_status`, `delete_flag`, `delete_reason`, `createtime`, `updatetime`, `mysqltime`, `signup_step`, `notification_send_status`, `view_home`, `manage_home`, `view_my_add`, `manage_my_add`, `chat`, `view_unavailability`, `manage_unavailability`, `view_my_wallet`, `view_history` FROM `user_master` WHERE user_id = ? and delete_flag=0';
    const query = "SELECT user_id,staff_id, login_type, login_type_first, owner_id, user_type, email, password, f_name, l_name, name, dob, role_id, age, phone_code, mobile, otp, otp_verify, image, merchant_id, owner_company_name, staff_id, gender, country_id, city_id, address, latitude, longitude, zipcode, bio, user_verify, active_flag, approve_flag, profile_complete, signup_steps, language_id, facebook_id, google_id, twitter_id, instagram_id, apple_id, location_status, notification_status, delete_flag, delete_reason, createtime, updatetime, mysqltime, signup_step, notification_send_status, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, staff_add_by, privileges FROM user_master WHERE user_id = ? and delete_flag = 0"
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
                user_type_lable: "0=admin,1=user , 2 = staff, 3 = owner, 4 = subadmin",
                email: userData.email,
                name: userData.name,
                username: userData.f_name,
                fullname: userData.l_name,
                merchant_id: userData.merchant_id,
                company_name: userData.owner_company_name,
                dob: userData.dob,
                staff_id: userData.staff_id,
                // dob_formated : moment(userData.dob).format('DD/MM/YYYY'),
                age: userData.age,
                country: userData.country_id,
                city: userData.city_id,
                city: userData.role_id,
                mobile: userData.mobile,
                otp: userData.otp,
                otp_verify: userData.otp_verify,
                image: userData.image,
                gender: userData.gender,
                gender_lable: "0 for Male, 1 for Female,2 for Other",
                address: userData.address,
                latitude: userData.latitude,
                longitude: userData.longitude,
                zipcode: userData.zipcode,
                active_flag: userData.active_flag,
                approve_flag: userData.approve_flag,
                profile_complete: userData.profile_complete,
                instagram_id: userData.instagram_id,
                language_id: userData.language_id,
                facebook_id: userData.facebook_id,
                google_id: userData.google_id,
                apple_id: userData.apple_id,
                notification_status: userData.notification_status,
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
                total_rating: await getAllTripRating(userData.user_id)
            };
            return userDataArray;
        } else {
            return null;
        }
    } catch (error) {
        throw error;
    }
}


async function getAllTripRating(owner_id) {
    return new Promise((resolve, reject) => {
        const fetchRatings = `SELECT AVG(rrm.total_rating) AS average_rating FROM rating_review_master AS rrm JOIN user_master AS um ON um.user_id = rrm.user_id WHERE rrm.delete_flag = 0 AND rrm.owner_id = ?`;
        connection.query(fetchRatings, [owner_id], (error, resultRating) => {
            if (error) {
                reject(error.message)
            }
            return resolve(resultRating.length > 0 ? (resultRating[0].average_rating != null) ? resultRating[0].average_rating : 0 : 0)
        })
    })
}
function fetchUserData(userId, callback) {
    const query = "SELECT * FROM user_master WHERE user_id = ? AND delete_flag =0";

    connection.query(query, [userId], async (error, results) => {
        if (error) {
            callback(error, null);
            return;
        }

        if (results.length > 0) {

            const userData = results[0];
            let login_type_name = 'NA';
            let login_type_first_name = 'NA';
            if (userData.login_type == 0) {
                login_type_name = 'app';
            } else if (userData.login_type == 1) {
                login_type_name = 'google';
            } else if (userData.login_type == 2) {
                login_type_name = 'apple';
            }
            if (userData.login_type_first == 0) {
                login_type_first_name = 'app';
            } else if (userData.login_type_first == 1) {
                login_type_first_name = 'google';
            } else if (userData.login_type_first == 2) {
                login_type_first_name = 'apple';
            }

            const userDataArray = {
                user_id: userData.user_id,
                login_type: login_type_name,
                login_type_first: login_type_first_name,
                user_type: userData.user_type,
                email: userData.email,
                username: userData.f_name,
                fullname: userData.l_name,
                name: userData.name,
                phone_code: userData.phone_code,
                mobile: userData.mobile,
                otp: userData.otp,
                dob: userData.dob,
                dob_formated: moment(userData.dob).format('DD/MM/YYYY'),
                otp_verify: userData.otp_verify,
                image: userData.image,
                merchant_id: userData.merchant_id,
                company_name: userData.owner_company_name,
                gender_label: "0 for Male, 1 for Female,2 for Other",
                gender: userData.gender,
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
                bio: userData.bio,
                signup_step: userData.signup_step,
                notification_send_status: userData.notification_send_status,
                view_home: userData.view_home,
                manage_home: userData.manage_home,
                view_my_add: userData.view_my_add,
                manage_my_add: userData.manage_my_add,
                chat: userData.chat,
                view_unavailability: userData.view_unavailability,
                manage_unavailability: userData.manage_unavailability,
                view_my_wallet: userData.view_my_wallet,
                view_history: userData.view_history,
                total_rating: await getAllTripRating(userData.user_id) ? await getAllTripRating(userData.user_id) : 0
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

async function getDestinatonData(destination_id) {
    return new Promise((resolve, reject) => {
        var sqlSelectDestination = "SELECT destination_id, destination_image, destination_english, destination_arabic FROM destination_master WHERE delete_flag = 0 AND destination_id = ?";
        connection.query(sqlSelectDestination, [destination_id], async (error, resultDestination) => {
            if (error) reject(error.message);
            return resolve(resultDestination.length > 0 ? [resultDestination[0].destination_english, resultDestination[0].destination_arabic] : "NA")
        })
    })
}


async function getTripActivity(activity_id) {
    return new Promise((resolve, reject) => {
        let ids = activity_id.split(',').map(id => Number(id.trim())).filter(id => !isNaN(id));
        if (!ids.length) return resolve("NA");
        const sqlSelectActivity = `SELECT name_english, name_arabic FROM trip_type_master WHERE delete_flag = 0 AND trip_type_id IN (${ids.map(() => '?').join(',')})`;
        connection.query(sqlSelectActivity, ids, (error, resultActivity) => {
            if (error) return reject(error.message);
            if (!resultActivity.length) return resolve("NA");
            return resolve(resultActivity.length > 0 ? resultActivity : "NA");
        });
    });
}


async function getTripRatings(trip_id) {
    return new Promise((resolve, reject) => {
        var sqlSelectDestination = "SELECT ROUND(AVG((IFNULL(clean, 0) + IFNULL(captain, 0) + IFNULL(hospitality, 0) + IFNULL(food, 0) + IFNULL(equipment, 0) + IFNULL(entertainment, 0)) / 6), 1) AS total_avg_rating, ROUND(AVG( (IFNULL(clean, 0) + IFNULL(captain, 0) + IFNULL(hospitality, 0) + IFNULL(food, 0) + IFNULL(equipment, 0) + IFNULL(entertainment, 0)) / 6 )) AS rating_index FROM rating_review_master WHERE delete_flag = 0 AND trip_id = ?;";
        connection.query(sqlSelectDestination, [trip_id], async (error, resultRating) => {
            if (error) reject(error.message);
            return resolve(resultRating.length > 0 ? resultRating[0].total_avg_rating != null ? resultRating[0].total_avg_rating : "NA" : "NA")
        })
    })
}


async function getCountryName(country_id) {
    return new Promise((resolve, reject) => {
        const sql = `SELECT country_id, country FROM country_master WHERE country_id = ? AND delete_flag = 0`;

        connection.query(sql, [country_id], (err, results) => {
            if (err) return reject(err);
            if (results && results.length > 0) {
                resolve({ country_id: results[0].country_id, country_name: results[0].country });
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
module.exports = { hashPassword, generateOTP, getUserData, DeviceTokenStore_1_Signal, fetchUserData, getDestinatonData, getTripRatings, getTripActivity, getCountryName, getCityName };
