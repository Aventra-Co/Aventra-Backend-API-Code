const connection = require('../Model/connection.js');
const languageMessage = require('../Controller/languageMessage');
const { generateOTP } = require('../Controller/function');
const moment = require('moment-timezone');
const multer = require('multer');
require("dotenv").config();
const { getDestinatonData, getTripRatings, getTripActivity } = require('./function.js');
let createtime = moment().tz(process.env.TIME_ZONE).format('YYYY-MM-DD HH:mm:ss');
let updatetime = moment().tz(process.env.TIME_ZONE).format('YYYY-MM-DD HH:mm:ss');

const kuwaitTime = moment().tz(process.env.TIME_ZONE).format('YYYY-MM-DD');
let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");

// API for fetch ongoing and upcoming trips on home page start
// const homePageAPI = async (request, response) => {
//     const { user_id } = request.query;
//     try {
//         if (!user_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
//         }
//         const CheckUser = await new Promise((resolve, reject) => {
//             const query = "SELECT user_id,owner_id, active_flag, user_type FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 2 OR user_type = 3)";
//             connection.query(query, [user_id], (error, result) => {
//                 if (error) reject(error);
//                 else resolve(result);
//             });
//         });
//         if (CheckUser.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
//         }
//         if (CheckUser[0].active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
//         }
//         let Ids;
//         if (CheckUser[0].user_type == 2) {
//             Ids = CheckUser[0].owner_id;
//         }
//         if (CheckUser[0].user_type == 3) {
//             Ids = user_id;
//         }



//         const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?"
//         connection.query(deleteChat, [user_id], async (deleteError, deleteResult) => {
//             if (deleteError) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: deleteError.message })
//             }


//             const upcoming_trip = await upcomingTrip(Ids);
//             const ongoing_trip = await ongoingTrip(Ids);
//             const { notificationCount } = await getNotificationCount(user_id);
//             return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, notificationCount, upcoming_trip: upcoming_trip, ongoing_trip: ongoing_trip })
//         })
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
//     }
// }

const homePageAPI = async (request, response) => {
    const { user_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }

        // CHECK USER
        const CheckUser = await new Promise((resolve, reject) => {
            const query = `
                SELECT user_id, owner_id, active_flag, user_type
                FROM user_master 
                WHERE user_id = ? AND delete_flag = 0 
                  AND (user_type = 2 OR user_type = 3)
            `;
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
        }

        if (CheckUser[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }

        let finalUserIds = [];

        // -------------------------
        // LOGIC TO COLLECT USER IDs
        // -------------------------

        if (CheckUser[0].user_type == 3) {
            // OWNER → fetch owner + all staff
            const ownerId = CheckUser[0].user_id;

            finalUserIds.push(ownerId);

            // GET ALL STAFF OF THIS OWNER
            const staffList = await new Promise((resolve, reject) => {
                const sql = `SELECT user_id FROM user_master WHERE owner_id = ? AND user_type = 2 AND delete_flag = 0`;
                connection.query(sql, [ownerId], (err, res) => {
                    if (err) reject(err);
                    resolve(res);
                });
            });

            staffList.forEach(s => finalUserIds.push(s.user_id));
        }
        else if (CheckUser[0].user_type == 2) {
            // STAFF → fetch staff + its owner
            const staffId = CheckUser[0].user_id;
            const ownerId = CheckUser[0].owner_id;

            finalUserIds.push(staffId, ownerId);
        }

        // Convert to CSV for SQL IN ()
        const userIdList = finalUserIds.join(",");

        // DELETE chat
        const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?";
        connection.query(deleteChat, [user_id], async (deleteError) => {
            if (deleteError) {
                return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: deleteError.message
                });
            }

            // PASS MULTIPLE USER IDs TO TRIP FUNCTIONS
            const upcoming_trip = await upcomingTrip(userIdList);
            const ongoing_trip = await ongoingTrip(userIdList);

            const { notificationCount } = await getNotificationCount(user_id);

            return response.status(200).json({
                success: true,
                msg: languageMessage.msgDataFound,
                notificationCount,
                upcoming_trip,
                ongoing_trip
            });
        });
    }
    catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
            key: '2'
        });
    }
};





const getNotificationCount = async (user_id) => {
    try {
        if (!user_id) return { notificationCount: 0 };

        const query = `
            SELECT COUNT(notification_message_id) AS count 
            FROM user_notification_message 
            WHERE delete_flag = 0 AND other_user_id = ? AND read_status = 0
        `;

        const countResult = await new Promise((resolve, reject) => {
            connection.query(query, [user_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });

        const count = countResult?.[0]?.count || 0;
        return { notificationCount: count };

    } catch (error) {
        return { notificationCount: 0 };
    }
};


const getHistory = async (request, response) => {
    const { user_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        const CheckUser = await new Promise((resolve, reject) => {
            const query = "SELECT user_id,owner_id, active_flag, user_type FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 2 OR user_type = 3)";
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });
        if (CheckUser.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
        }
        if (CheckUser[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }
        let Ids;
        if (CheckUser[0].user_type == 2) {
            Ids = CheckUser[0].owner_id;
        }
        if (CheckUser[0].user_type == 3) {
            Ids = user_id;
        }
        const history_trip = await historyTrip(Ids);
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, history_trip: history_trip })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}

// API for fetch ongoing and upcoming trips on home page end


// =============================================================================================================
const fetchCountry = async (request, response) => {
    try {
        let fetchCountry = "SELECT country_id, country_name, country_name_arabic, createtime FROM country_master WHERE delete_flag = 0";
        connection.query(fetchCountry, async (error, info) => {
            if (error) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
            }
            if (info.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, country_arr: [] })
            }
            let country_arr = [];
            for (let data of info) {
                country_arr.push({
                    country_id: data.country_id,
                    country_name: [data.country_name, data.country_name_arabic],

                    createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
                })
            }
            return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, country_arr: country_arr })
        })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// fetch city by country id . 
const fetchCity = async (request, response) => {
    const { country_id } = request.query;
    try {
        if (!country_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'country_id' });
        }
        let result = await new Promise((resolve, reject) => {
            let fetchCity = "SELECT city_id, city_name, city_name_arabic FROM city_master WHERE country_id = ? AND delete_flag = 0";
            connection.query(fetchCity, [country_id], async (error, info) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(info)
                }
            })
        })
        let city_arr = [];
        if (result.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, city_arr: [] })
        }
        for (let data of result) {
            city_arr.push({
                city_id: data.city_id,
                city_name: [data.city_name, data.city_name_arabic],
            })
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, city_arr: city_arr })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// fetch all roles
const fetchRoles = async (request, response) => {
    try {
        let fetchRole = "SELECT role_id, role_english, role_arabic, role_french, role_italian, role_korean FROM role_master WHERE delete_flag = 0";
        connection.query(fetchRole, async (err, res) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message })
            }
            if (res.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
            }
            let role_arr = [];
            for (let data of res) {
                role_arr.push({
                    role_id: data.role_id,
                    role: [data.role_english, data.role_arabic, data.role_french, data.role_italian, data.role_korean],
                })
            }
            return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, role_arr: role_arr })
        })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// add boat 
const addBoat = async (request, response) => {
    const { owner_id, boat_name_english, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, boat_brand } = request.body;
    try {
        const boat_image = request.file ? request.file.filename : null;
        if (!owner_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_id' });
        }
        if (!boat_name_english) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_name_english' });
        }
        if (!boat_brand) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_brand' });
        }
        if (!boat_registration_number) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_registration_number' });
        }
        if (!boat_year) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_year ' });
        }
        // if (!boat_image) {
        //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_image' });
        // }
        if (!boat_size) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_size' });
        }
        if (!boat_capacity) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_capacity' });
        }
        if (!cabins) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'cabins' });
        }
        if (!toilet) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'toilet' });
        }
        const userCheck = await new Promise((resolve, reject) => {
            let query = "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type IN (2,3)";
            connection.query(query, [owner_id], async (error, result) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(result)
                }
            })
        })
        if (userCheck.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        if (userCheck[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
        }
        let checkName = await new Promise((resolve, reject) => {
            let check = "SELECT boat_id, boat_name_english FROM boat_master WHERE boat_name_english = ? AND delete_flag = 0";
            connection.query(check, [boat_name_english], async (err, res) => {
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        if (checkName.length > 0) {
            return response.status(200).json({ success: false, msg: languageMessage.boatExist })
        }
        let result = await new Promise((resolve, reject) => {
            let Insert = "INSERT INTO `boat_master`(`boat_brand`, `user_id`,`boat_image`,`boat_name_english`,`boat_registration_number`, `boat_year`, `boat_size`, `boat_capacity`, `cabins`, `toilet`, `createtime`, `updatetime`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)";
            let value = [boat_brand, owner_id, boat_image, boat_name_english, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, createtime, updatetime]
            connection.query(Insert, value, async (err, res) => {
                console.log(err, res);
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        if (result.affectedRow == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.boatError })
        }
        return response.status(200).json({ success: true, msg: languageMessage.boatInsert })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// edit boat 
const editBoat = async (request, response) => {
    const { boat_id, boat_name_english, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, boat_brand } = request.body;
    try {
        if (!boat_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_id' });
        }
        if (!boat_name_english) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_name_english' });
        }

        if (!boat_brand) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_brand' });
        }
        // if (!boat_name_arabic) {
        //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_name_arabic' });
        // }
        // if (!boat_name_french) {
        //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_name_french' });
        // }
        // if (!boat_name_italian) {
        //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_name_italian' });
        // }
        // if (!boat_name_korean) {
        //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_name_korean' });
        // }
        if (!boat_registration_number) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_registration_number' });
        }
        if (!boat_year) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_year ' });
        }
        if (!boat_size) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_size' });
        }
        if (!boat_capacity) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_capacity' });
        }
        if (!cabins) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'cabins' });
        }
        if (!toilet) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'toilet' });
        }
        let checkBoat = await new Promise((resolve, reject) => {
            let check = "SELECT boat_id, boat_image, boat_name_english FROM boat_master WHERE boat_id = ? AND delete_flag = 0 ";
            connection.query(check, [boat_id], async (err, res) => {
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        if (checkBoat.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }

        const boat_image = request.file ? request.file.filename : checkBoat[0].boat_image;
        // let boat_image = (request.file.filename) ? request.file.filename : checkBoat[0].boat_image;

        let checkName = await new Promise((resolve, reject) => {
            let check = "SELECT boat_id, boat_name_english FROM boat_master WHERE boat_name_english = ? AND delete_flag = 0 AND boat_id != ?";
            connection.query(check, [boat_name_english, boat_id], async (err, res) => {
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        //  return response.status(200).json({ success: false, msg: languageMessage.boatExist ,checkName : checkName,boat_image : boat_image})
        if (checkName.length > 0) {
            return response.status(200).json({ success: false, msg: languageMessage.boatExist })
        }
        let result = await new Promise((resolve, reject) => {
            let updateQuery = "UPDATE boat_master SET boat_brand = ?, boat_image =?,boat_name_english = ?, boat_registration_number = ?, boat_year = ?, boat_size = ?, boat_capacity = ?, cabins = ?, toilet = ?, updatetime = ? WHERE boat_id = ?";
            let values = [boat_brand, boat_image, boat_name_english, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, updatetime, boat_id];
            connection.query(updateQuery, values, async (err, res) => {
                console.log(err, res);
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        if (result.affectedRow == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.boatUpdateError })
        }
        return response.status(200).json({ success: true, msg: languageMessage.boatUpdated })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// delete boat
const deleteBoat = async (request, response) => {
    const { boat_id } = request.body;
    try {
        if (!boat_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_id' });
        }
        let checkBoat = await new Promise((resolve, reject) => {
            let check = "SELECT boat_id FROM boat_master WHERE boat_id = ? AND delete_flag = 0";
            connection.query(check, [boat_id], async (err, res) => {
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        if (checkBoat.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        let DeleteBoat = await new Promise((resolve, reject) => {
            let check = "UPDATE boat_master SET delete_flag = 1 WHERE boat_id = ?";
            connection.query(check, [boat_id], async (err, res) => {
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        })
        if (DeleteBoat.affectedRow == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.BoatDeleteError })
        }
        return response.status(200).json({ success: true, msg: languageMessage.BoatDeleted })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// fetch all boats
// const fetchAllBoats = async (request, response) => {
//     const { owner_id, type } = request.query;
//     try {
//         if (!owner_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_id' })
//         }
//         if (!type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'type' })
//         }

//         let other_id = 0

//         if (type == 2) {
//             const getOtherId = await new Promise((resolve, reject) => {
//                 let query = "SELECT owner_id FROM user_master WHERE user_id = ? AND delete_flag = 0"
//                 connection.query(query, [owner_id], (error, result) => {
//                     if (error) {
//                         reject(error)
//                     }
//                     else {
//                         resolve(result)
//                     }
//                 })
//             })

//             if (getOtherId.length == 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, key: 'Owner' })
//             }
//             other_id = getOtherId[0].owner_id
//         }
//         else if (type == 3) {
//             const getOtherId = await new Promise((resolve, reject) => {
//                 let query = "SELECT user_id FROM user_master WHERE owner_id = ? AND delete_flag = 0"
//                 connection.query(query, [owner_id], (err, res) => {
//                     if (err) {
//                         reject(err)
//                     }
//                     else {
//                         resolve(res)
//                     }
//                 })
//             })
//             if (getOtherId.length > 0) {
//                 other_id = getOtherId[0].user_id
//             }

//         }

//         const userCheck = await new Promise((resolve, reject) => {
//             let query = "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//             connection.query(query, [owner_id], async (error, result) => {
//                 if (error) {
//                     reject(error);
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         })
//         if (userCheck.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
//         }
//         if (userCheck[0].active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
//         }
//         let fetchBoat = await new Promise((resolve, reject) => {
//             let fetchData = "SELECT `boat_id`,boat_brand, `boat_name_english`, `boat_name_arabic`, `boat_name_french`, `boat_name_italian`, `boat_name_korean`, `boat_registration_number`, `boat_year`, `boat_size`, `boat_capacity`, `cabins`, `toilet`,`createtime` FROM `boat_master` WHERE delete_flag = 0 AND user_id IN(?,?) ORDER BY createtime DESC";
//             connection.query(fetchData, [owner_id, other_id], async (error, data) => {
//                 if (error) {
//                     reject(error)
//                 }
//                 else {
//                     resolve(data)
//                 }
//             })
//         });
//         if (fetchBoat.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, boat_arr: [] })
//         }
//         let boat_arr = [];
//         for (let item of fetchBoat) {
//             boat_arr.push({
//                 boat_id: item.boat_id,
//                 boat_name_english: item.boat_name_english,
//                 boat_registration_number: item.boat_registration_number,
//                 boat_year: item.boat_year,
//                 boat_brand: item.boat_brand,
//                 boat_size: item.boat_size,
//                 boat_capacity: item.boat_capacity,
//                 cabins: item.cabins,
//                 toilet: item.toilet,
//                 createtime: moment(item.createtime).format("DD-MM-YYYY hh:ss A"),
//             })
//         }
//         return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, boat_arr: boat_arr, other_id: other_id })
//     }
//     catch (error) {
//         return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
//     }
// }

const fetchAllBoats = async (request, response) => {
    const { owner_id, type } = request.query;
    try {
        if (!owner_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_id' })
        }
        // if (!type) {
        //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'type' })
        // }

        let other_ids = [];

        if (type == 2) {
            // Get owner_id of the staff
            const getOwnerId = await new Promise((resolve, reject) => {
                const query = "SELECT owner_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
                connection.query(query, [owner_id], (error, result) => {
                    if (error) return reject(error);
                    else return resolve(result);
                });
            });

            if (getOwnerId.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, key: 'Owner' });
            }

            const actual_owner_id = getOwnerId[0].owner_id;

            // Get all user_ids under this owner (owner + all staff)
            const getAllUnderOwner = await new Promise((resolve, reject) => {
                const query = "SELECT user_id FROM user_master WHERE (owner_id = ? OR user_id = ?) AND delete_flag = 0";
                connection.query(query, [actual_owner_id, actual_owner_id], (err, res) => {
                    if (err) return reject(err);
                    else return resolve(res.map(row => row.user_id));
                });
            });

            other_ids = getAllUnderOwner;
        }

        else if (type == 3) {
            // Owner: get all their staff user IDs
            const getOtherIds = await new Promise((resolve, reject) => {
                const query = "SELECT user_id FROM user_master WHERE owner_id = ? AND delete_flag = 0";
                connection.query(query, [owner_id], (err, res) => {
                    if (err) reject(err);
                    else resolve(res.map(row => row.user_id));
                });
            });

            // Include owner_id too
            other_ids = [owner_id, ...getOtherIds];
        } else {
            // fallback in case other types come
            other_ids = [owner_id];
        }

        // Check if user exists and is active
        const userCheck = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
            connection.query(query, [owner_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (userCheck.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }

        if (userCheck[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }

        // Fetch boats for all the collected user_ids
        const fetchBoat = await new Promise((resolve, reject) => {
            const fetchData = `
                SELECT boat_id, boat_brand, boat_name_english, boat_name_arabic, 
                       boat_name_french, boat_name_italian, boat_name_korean, 
                       boat_registration_number, boat_year, boat_size, 
                       boat_capacity, cabins, toilet, createtime 
                FROM boat_master 
                WHERE delete_flag = 0 AND user_id IN (?) 
                ORDER BY createtime DESC
            `;
            connection.query(fetchData, [other_ids], (error, data) => {
                if (error) reject(error);
                else resolve(data);
            });
        });

        if (fetchBoat.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, boat_arr: [] });
        }

        const boat_arr = fetchBoat.map(item => ({
            boat_id: item.boat_id,
            boat_name_english: item.boat_name_english,
            boat_registration_number: item.boat_registration_number,
            boat_year: item.boat_year,
            boat_brand: item.boat_brand,
            boat_size: item.boat_size,
            boat_capacity: item.boat_capacity,
            cabins: item.cabins,
            toilet: item.toilet,
            createtime: moment(item.createtime).format("DD-MM-YYYY hh:mm A"),
        }));

        return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            boat_arr: boat_arr,
            other_ids: other_ids
        });

    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
            key: '2'
        });
    }
};



// fetch trip type 
const fetchTripType = async (request, response) => {
    try {
        let fetchTripType = await new Promise((resolve, reject) => {
            let fetchData = "SELECT `trip_type_id`, `name_english`, `name_arabic`, `name_french`, `name_italian`, `name_korean`, `delete_flag`, `createtime`, `updatetime`, `mysqltime` FROM `trip_type_master` WHERE delete_flag = 0";
            connection.query(fetchData, async (error, data) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(data)
                }
            })
        });
        if (fetchTripType.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_type_arr: [] })
        }
        let trip_type_arr = [];
        for (let item of fetchTripType) {
            trip_type_arr.push({
                trip_type_id: item.trip_type_id,
                name: [item.name_english, item.name_arabic, item.name_french, item.name_italian, item.name_korean],
            })
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, trip_type_arr: trip_type_arr })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// fetch all equipments 
const fetchEquipments = async (request, response) => {
    try {
        let fetchEquipments = await new Promise((resolve, reject) => {
            let fetchData = "SELECT `equipment_id`, `equipment_english`, `equipment_arabic`, `equipment_french`, `equipment_italian`, `equipment_korean`, `delete_flag`, `createtime`, `updatetime`, `mysqltime` FROM `equipment_master` WHERE delete_flag = 0";
            connection.query(fetchData, async (error, data) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(data)
                }
            })
        });
        if (fetchEquipments.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, equipment_arr: [] })
        }
        let equipment_arr = [];
        for (let item of fetchEquipments) {
            equipment_arr.push({
                equipment_id: item.equipment_id,
                equipment: [item.equipment_english, item.equipment_arabic, item.equipment_french, item.equipment_italian, item.equipment_korean],
            })
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, equipment_arr: equipment_arr })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// fetch food sub category 
const fetchFoodSubCategory = async (request, response) => {
    try {
        let fetchFood = await new Promise((resolve, reject) => {
            let fetch = "SELECT food_sub_category_id, food_category_id, food_sub_category_english FROM food_sub_category_master WHERE delete_flag = 0";
            connection.query(fetch, async (error, result) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(result)
                }
            })
        });
        let food_arr = [];
        if (fetchFood.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, food_arr: [] })
        }
        for (let data of fetchFood) {
            food_arr.push({
                food_sub_category_id: data.food_sub_category_id,
                food_sub_category_english: data.food_sub_category_english,
            })
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, food_arr: food_arr })
    }
    catch (error) {
        return response.status({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// fetch all activity
// const fetchActivity = async (request, response) => {
//     try {
//         let fetchActivity = await new Promise((resolve, reject) => {
//             let fetch = "SELECT trip_type_id , name_english,name_arabic FROM trip_type_master WHERE delete_flag = 0";
//             connection.query(fetch, async (error, result) => {
//                 if (error) {
//                     reject(error);
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         });
//         if (fetchActivity.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, activity_arr: [] })
//         }
//         let activity_arr = [];
//         for (let data of fetchActivity) {
//             activity_arr.push({
//                 trip_type_id: data.trip_type_id,
//                 activity_english: [data.name_english,data.name_arabic],
//             })
//         }
//         return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, activity_arr: activity_arr })
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
//     }
// }


const fetchActivity = async (request, response) => {
    const { user_id, destination_id } = request.query;
    if (!user_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
    if (!destination_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'destination_id' });
    try {
        const checkUser = 'SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0';
        connection.query(checkUser, [user_id], async (err, res) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (res.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (res[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            const activity_arr = await getAllActivityByDestinations(destination_id);
            return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, activity_arr: activity_arr })
        });
    } catch (err) {
        return response.status(200).json({ success: true, msg: languageMessage.internalServerError })
    }
}

async function getAllActivityByDestinations(destination_id) {
    return new Promise((resolve, reject) => {
        const sqlSelect = `SELECT am.trip_type_id,am.image,am.name_english,am.name_arabic,dm.destination_id,dm.destination_image,dm.destination_english,dm.destination_arabic FROM destination_master dm JOIN destination_activity_master dam ON dm.destination_id = dam.destination_id JOIN trip_type_master am ON dam.activity_id = am.trip_type_id WHERE dm.delete_flag = 0 AND dam.delete_flag = 0 AND am.delete_flag = 0 AND dam.destination_id = ?`;

        connection.query(sqlSelect, [destination_id], async (error, result) => {
            if (error) {
                return reject(error.message);
            }

            if (result.length === 0) {
                return resolve("NA");
            }

            const activity_arr = [];
            for (const data of result) {
                activity_arr.push({
                    activity_id: data.trip_type_id,
                    image: data.image,
                    activity_english: [data.name_english, data.name_arabic],
                });
            }

            resolve(activity_arr);
        });
    });
}
// fetch destination
const fetchDestinations = async (request, response) => {
    try {
        let FetchDestination = await new Promise((resolve, reject) => {
            let destination = "SELECT destination_id , destination_english FROM destination_master WHERE delete_flag = 0";
            connection.query(destination, async (error, result) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(result)
                }
            })
        });
        if (FetchDestination.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, destination_arr: [] })
        }
        let destination_arr = [];
        for (let data of FetchDestination) {
            destination_arr.push({
                destination_id: data.destination_id,
                destination_english: data.destination_english,
            })
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, destination_arr: destination_arr })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
    }
}



// const addTrip = async (request, response) => {
//     try {
//         const {
//             captain_name_english, trip_time, user_id, captain_name_arabic, trip_close_time,
//             trip_open_time, fixed_time, max_people, contact_number, discount, coupon_discount,
//             description_english, gender, description_arabic, country_id, city_id, trip_type_id,
//             trip_date_type, advertisement_type, boat_id, pickup_point, latitude, longitude,
//             price_per_hour, minimum_hours, idle_hours, free_to_cancel, trip_date, destination_id,
//             coupon_code, start_date, end_date
//         } = request.body;

//         const addonFields = {};
//         const addonSubCategories = {};

//         // Get all possible addon arrays from request (fields ending with _arr)
//         const addonNames = Object.keys(request.body).filter(key =>
//             key.endsWith('_arr') && key !== 'image'
//         );

//         // Process each addon field
//         for (const addonName of addonNames) {
//             try {
//                 addonFields[addonName] = Array.isArray(request.body[addonName])
//                     ? request.body[addonName]
//                     : JSON.parse(request.body[addonName]);

//                 // Store with base name (e.g., "food" from "food_arr")
//                 const baseName = addonName.replace('_arr', '');
//                 addonSubCategories[baseName] = addonFields[addonName];
//             } catch (error) {
//                 return response.status(200).json({
//                     success: false,
//                     message: `Invalid format for ${addonName}`,
//                     error: error.message
//                 });
//             }
//         }



//         const requiredFields = [
//             "captain_name_english", "trip_time", "user_id", "max_people",
//             "contact_number", "gender", "country_id", "city_id", "trip_date_type",
//             "advertisement_type", "boat_id", "pickup_point", "latitude", "longitude",
//             "price_per_hour", "minimum_hours", "idle_hours", "free_to_cancel", "destination_id"
//         ];

//         // Check for missing required fields
//         for (let field of requiredFields) {
//             if (!request.body[field]) {
//                 return response.status(200).json({
//                     success: false,
//                     message: `${field} is required`,
//                     data: request.body
//                 });
//             }
//         }



//         if (coupon_code) {
//             if (!start_date) {
//                 return response.status(200).json({
//                     success: false,
//                     message: languageMessage.msg_empty_param,
//                     key: 'start_date'
//                 });
//             }
//             if (!end_date) {
//                 return response.status(200).json({
//                     success: false,
//                     message: languageMessage.msg_empty_param,
//                     key: 'end_date'
//                 });
//             }
//         }

//         // Validate trip_time fields
//         if (trip_time === 0) {
//             if (!trip_close_time) return response.status(200).json({
//                 success: false,
//                 message: `trip_close_time is required when trip_time is 0`
//             });
//             if (!trip_open_time) return response.status(200).json({
//                 success: false,
//                 message: `trip_open_time is required when trip_time is 0`
//             });
//         } else if (trip_time === 1) {
//             if (!fixed_time) return response.status(200).json({
//                 success: false,
//                 message: `fixed_time is required when trip_time is 1`
//             });
//         }

//         // Validate trip_date_type
//         if (trip_date_type === 1 && !trip_date) {
//             return response.status(200).json({
//                 success: false,
//                 message: `trip_date is required when trip_date_type is 1`
//             });
//         }



//         // Boat availability check before inserting trip
//         if (trip_date) {

//             const givenDate = moment(trip_date, "YYYY-MM-DD");
//             const dayOfWeek = givenDate.day(); // 0=Sun, 5=Fri, 6=Sat

//             const trips = await new Promise((resolve, reject) => {
//                 const sql = `
//                     SELECT trip_date, dates 
//                     FROM trip_master 
//                     WHERE boat_id = ? AND delete_flag = 0
//                 `;
//                 connection.query(sql, [boat_id], (err, result) => {
//                     if (err) reject(err);
//                     else resolve(result);
//                 });
//             });

//             let isAvailable = true;

//             for (const trip of trips) {
//                 if (trip.trip_date == 0) {
//                     // All-day trip → unavailable
//                     isAvailable = false;
//                     break;
//                 } else if (trip.trip_date == 1) {
//                     // Specific dates
//                     if (trip.dates) {
//                         const tripDates = trip.dates.split(",").map(d => d.trim());
//                         if (tripDates.includes(trip_date)) {
//                             isAvailable = false;
//                             break;
//                         }
//                     }
//                 } else if (trip.trip_date == 3) {
//                     // Weekends only
//                     if (dayOfWeek == 0 || dayOfWeek == 5 || dayOfWeek == 6) {
//                         isAvailable = false;
//                         break;
//                     }
//                 }
//             }

//             if (!isAvailable) {
//                 return response.status(200).json({
//                     success: false,
//                     message: [`Boat with ID ${boat_id} is not available on preferred date ${trip_date}`, `Boat with ID ${boat_id} is not available on preferred date ${trip_date}`]
//                 });
//             }
//         }




//         // Handle file uploads
//         const images = request.files?.image;
//         if (!images || images.length === 0) {
//             return response.status(200).json({
//                 success: false,
//                 message: `At least one image is required`
//             });
//         }
//         const coverImage = request.files['coverImage'] ? request.files['coverImage'][0].filename : null;

//         // Generate unique ID and current timestamp
//         const random_id = await generateOTP(10);
//         const currentTime = new Date();

//         // Main trip insert query
//         const InsertQuery = `INSERT INTO trip_master 
//       (user_id, random_id, trip_image, advertisement_type, captain_name_english, 
//       captain_name_arabic, contact_number, gender, country_id, trip_type_id, boat_id, 
//       city_id, pickup_point, latitude, longitude, max_people, description_english, 
//       description_arabic, idle_hours, coupon_discount, discount, trip_time, from_time, 
//       to_time, minimum_hours, price_per_hour, trip_date, dates, free_to_cancel, createtime, 
//       updatetime,destination_id) 
//       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

//         const values = [
//             user_id,
//             random_id,
//             coverImage,
//             advertisement_type,
//             captain_name_english,
//             captain_name_arabic == null ? captain_name_english : captain_name_arabic,
//             contact_number,
//             gender,
//             country_id,
//             trip_type_id,
//             boat_id,
//             city_id,
//             pickup_point,
//             latitude,
//             longitude,
//             max_people,
//             description_english,
//             description_arabic,
//             idle_hours,
//             coupon_discount,
//             discount,
//             trip_time,
//             (trip_time == 0 ? trip_open_time : fixed_time),
//             trip_close_time,
//             minimum_hours,
//             price_per_hour,
//             trip_date_type,
//             trip_date,
//             free_to_cancel,
//             currentTime,
//             currentTime,
//             destination_id
//         ];

//         // Start database transaction
//         connection.beginTransaction(async (beginErr) => {
//             if (beginErr) {
//                 return response.status(200).json({
//                     success: false,
//                     message: "Transaction failed to start",
//                     error: beginErr.message
//                 });
//             }



//             try {
//                 // Insert main trip record
//                 connection.query(InsertQuery, values, async (error, resultInsert) => {
//                     if (error) {
//                         return connection.rollback(() => {
//                             response.status(200).json({
//                                 success: false,
//                                 message: error.message,
//                                 key: "1"
//                             });
//                         });
//                     }

//                     if (resultInsert.affectedRows === 0) {
//                         return connection.rollback(() => {
//                             response.status(200).json({
//                                 success: false,
//                                 message: "Trip creation unsuccessful"
//                             });
//                         });
//                     }

//                     const trip_id = resultInsert.insertId;

//                     // Insert into coupon_master if coupon_code exists
//                     if (coupon_code) {
//                         try {
//                             await new Promise((resolve, reject) => {
//                                 const couponQuery = `
//                     INSERT INTO coupon_master 
//                         (trip_id, coupon_code, start_date, end_date, createtime, updatetime) 
//                     VALUES (?, ?, ?, ?, NOW(), NOW())
//                 `;
//                                 connection.query(
//                                     couponQuery,
//                                     [trip_id, coupon_code, start_date, end_date],
//                                     (err, res) => err ? reject(err) : resolve(res)
//                                 );
//                             });
//                         } catch (couponErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({
//                                     success: false,
//                                     message: "Failed to insert coupon details",
//                                     error: couponErr.message
//                                 });
//                             });
//                         }
//                     }



//                     if (trip_time == 0) {
//                         try {

//                             const slotResult = await generateAndInsertSlots(trip_id, minimum_hours, idle_hours, trip_open_time, trip_close_time, trip_date_type, trip_date);
//                             if (!slotResult.success) {
//                                 return connection.rollback(() => {
//                                     response.status(200).json({
//                                         success: true,
//                                         message: languageMessage.slotError,
//                                         error: slotErr.message
//                                     });
//                                 });
//                             }

//                         } catch (slotErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({
//                                     success: true,
//                                     message: languageMessage.slotError,
//                                     error: slotErr.message
//                                 });
//                             });
//                         }
//                     } else if (trip_time == 1) {
//                         try {
//                             const slotResult = await generateFixedSlots(trip_id, trip_open_time)
//                             if (!slotResult.success) {
//                                 return connection.rollback(() => {
//                                     response.status(200).json({
//                                         success: true,
//                                         message: languageMessage.slotError,
//                                         error: slotErr.message
//                                     });
//                                 });
//                             }
//                         } catch (slotErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({
//                                     success: true,
//                                     message: languageMessage.slotError,
//                                     error: slotErr.message
//                                 });
//                             });
//                         }
//                     }


//                     try {
//                         // Insert trip images
//                         await Promise.all(images.map(img => {
//                             return new Promise((resolve, reject) => {
//                                 connection.query(
//                                     `INSERT INTO trip_image_master 
//                   (trip_id, image, createtime, updatetime) 
//                   VALUES (?,?,NOW(),NOW())`,
//                                     [trip_id, img.filename],
//                                     (err, res) => err ? reject(err) : resolve(res)
//                                 );
//                             });
//                         }));


//                         const addonInsertPromises = [];
//                         for (const [addonType, items] of Object.entries(addonSubCategories)) {
//                             // 1. Filter only checked items
//                             const checkedItems = items.filter(item => item.checkStatus == 1 || item.checked == 1);

//                             // 2. Create a unique map to store the latest entry for each addon_id + subcategory_id combo
//                             const uniqueMap = new Map();

//                             checkedItems.forEach(item => {
//                                 const key = `${item.addon_id}_${item.addon_subcategory_id || item.item_id}`;
//                                 uniqueMap.set(key, {
//                                     addon_id: parseInt(item.addon_id),
//                                     addon_subcategory_id: parseInt(item.addon_subcategory_id || item.item_id),
//                                     price: parseFloat(item.price) || 0
//                                 });
//                             });

//                             // 3. Insert unique items
//                             for (const data of uniqueMap.values()) {
//                                 addonInsertPromises.push(
//                                     new Promise((resolve, reject) => {
//                                         connection.query(
//                                             `INSERT INTO trip_addon_master 
//                         (addon_id, addon_subcategory_id, trip_id, price, createtime, updatetime) 
//                         VALUES (?, ?, ?, ?, NOW(), NOW())`,
//                                             [data.addon_id, data.addon_subcategory_id, trip_id, data.price],
//                                             (err, res) => err ? reject(err) : resolve(res)
//                                         );
//                                     })
//                                 );
//                             }
//                         }


//                         await Promise.all(addonInsertPromises);

//                         connection.commit((commitErr) => {
//                             if (commitErr) {
//                                 return connection.rollback(() => {
//                                     response.status(200).json({
//                                         success: false,
//                                         message: "Transaction commit failed",
//                                         error: commitErr.message
//                                     });
//                                 });
//                             }


//                             return response.status(200).json({
//                                 success: true,
//                                 message: "Trip created successfully",
//                                 trip_id: trip_id
//                             });
//                         });

//                     } catch (insertError) {
//                         connection.rollback(() => {
//                             console.error("Error during insertions:", insertError);
//                             response.status(200).json({
//                                 success: false,
//                                 message: "Error during insertions",
//                                 error: insertError.message
//                             });
//                         });
//                     }
//                 });
//             } catch (transactionError) {
//                 connection.rollback(() => {
//                     console.error("Transaction error:", transactionError);
//                     response.status(200).json({
//                         success: false,
//                         message: "Transaction failed",
//                         error: transactionError.message
//                     });
//                 });
//             }
//         });

//     } catch (error) {
//         console.error("Error:", error);
//         response.status(200).json({
//             success: false,
//             message: "Internal server error",
//             error: error.message
//         });
//     }
// };


const addTrip = async (request, response) => {
    try {
        const {
            captain_name_english, trip_time, user_id, captain_name_arabic, trip_close_time,
            trip_open_time, fixed_time, max_people, contact_number, discount, coupon_discount,
            description_english, gender, description_arabic, country_id, city_id, trip_type_id,
            trip_date_type, advertisement_type, boat_id, pickup_point, latitude, longitude,
            price_per_hour, minimum_hours, idle_hours, free_to_cancel, trip_date, destination_id,
            coupon_code, start_date, end_date
        } = request.body;

        const addonFields = {};
        const addonSubCategories = {};

        // Get all possible addon arrays from request (fields ending with _arr)
        const addonNames = Object.keys(request.body).filter(key =>
            key.endsWith('_arr') && key !== 'image'
        );

        // Process each addon field
        for (const addonName of addonNames) {
            try {
                addonFields[addonName] = Array.isArray(request.body[addonName])
                    ? request.body[addonName]
                    : JSON.parse(request.body[addonName]);

                // Store with base name (e.g., "food" from "food_arr")
                const baseName = addonName.replace('_arr', '');
                addonSubCategories[baseName] = addonFields[addonName];
            } catch (error) {
                return response.status(200).json({
                    success: false,
                    message: `Invalid format for ${addonName}`,
                    error: error.message
                });
            }
        }

        const requiredFields = [
            "captain_name_english", "trip_time", "user_id", "max_people",
            "contact_number", "gender", "country_id", "city_id", "trip_date_type",
            "advertisement_type", "boat_id", "pickup_point", "latitude", "longitude",
            "price_per_hour", "minimum_hours", "idle_hours", "free_to_cancel", "destination_id"
        ];

        // Check for missing required fields
        for (let field of requiredFields) {
            if (!request.body[field]) {
                return response.status(200).json({
                    success: false,
                    msg: `${field} is required`,
                    data: request.body
                });
            }
        }

        let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");


        if (coupon_code) {
            if (!start_date) {
                return response.status(200).json({
                    success: false,
                    msg: languageMessage.msg_empty_param,
                    key: 'start_date'
                });
            }
            if (!end_date) {
                return response.status(200).json({
                    success: false,
                    msg: languageMessage.msg_empty_param,
                    key: 'end_date'
                });
            }
        }



        // Validate trip_time fields
        if (trip_time === 0) {
            if (!trip_close_time) return response.status(200).json({
                success: false,
                msg: `trip_close_time is required when trip_time is 0`
            });
            if (!trip_open_time) return response.status(200).json({
                success: false,
                msg: `trip_open_time is required when trip_time is 0`
            });
        } else if (trip_time === 1) {
            if (!fixed_time) return response.status(200).json({
                success: false,
                msg: `fixed_time is required when trip_time is 1`
            });
        }

        // Validate trip_date_type
        if (trip_date_type === 1 && !trip_date) {
            return response.status(200).json({
                success: false,
                msg: `trip_date is required when trip_date_type is 1`
            });
        }

        // ---------- NEW: parse incoming times into 24-hour HH:mm:ss for DB ----------
        const parseTimeToSQL = (t) => {
            if (!t && t !== 0) return null;
            // Accept many common formats: "09:00 AM", "9 AM", "18:00", "6:00PM", "6:00 pm", "06:00", "06:00:00"
            const formats = [
                'HH:mm:ss', 'H:mm:ss',
                'HH:mm', 'H:mm',
                'hh:mm A', 'h:mm A',
                'hh A', 'h A',
                'hA', 'ha',
                'hh:mm:ss A', 'h:mm:ss A'
            ];
            let m = moment(t, formats, true);
            if (!m.isValid()) m = moment(t);
            if (!m.isValid()) return null;
            return m.format('HH:mm:ss');
        };

        // Convert times according to trip_time
        const dbFromTime = trip_time == 0 ? parseTimeToSQL(trip_open_time) : parseTimeToSQL(fixed_time);
        const dbToTime = trip_time == 0 ? parseTimeToSQL(trip_close_time) : (trip_close_time ? parseTimeToSQL(trip_close_time) : null);

        // If required times cannot be parsed, return error
        if (trip_time == 0 && (!dbFromTime || !dbToTime)) {
            return response.status(200).json({ success: false, msg: ["Invalid time format for open/close time", "Invalid time format for open/close time"], key: "from_time/to_time" });
        }
        if (trip_time == 1 && !dbFromTime) {
            return response.status(200).json({ success: false, msg: ["Invalid time format for fixed_time", "Invalid time format for fixed_time"], key: "fixed_time" });
        }
        // ---------------------------------------------------------------------------

        // Boat availability check before inserting trip
        if (trip_date) {
            const tripDatesArr = trip_date
                .split(",")
                .map(d => moment(d.trim(), "YYYY-MM-DD").format("YYYY-MM-DD"));

            for (const tripDateStr of tripDatesArr) {
                const unavs = await new Promise((resolve, reject) => {
                    const sql = `
                SELECT type, from_time, to_time 
                FROM unavailability_master 
                WHERE boat_id = ? AND date = ? AND delete_flag = 0
            `;
                    connection.query(sql, [boat_id, tripDateStr], (err, res) =>
                        err ? reject(err) : resolve(res || [])
                    );
                });

                if (unavs.length > 0) {
                    for (const ua of unavs) {
                        // Case 1: full-day unavailability
                        if (parseInt(ua.type) === 0) {
                            return response.status(200).json({
                                success: false,
                                msg: [
                                    `Boat is already marked unavailable for the full day on ${moment(tripDateStr).format("DD-MM-YYYY")}`, `Boat is already marked unavailable for the full day on ${moment(tripDateStr).format("DD-MM-YYYY")}`
                                ]
                            });
                        }

                        // Case 2: specific time unavailability
                        if (parseInt(ua.type) === 1 && ua.from_time && ua.to_time) {
                            return response.status(200).json({
                                success: false,
                                msg: [
                                    `Boat is already marked unavailable from ${moment(ua.from_time, "HH:mm:ss").format("hh:mm A")} to ${moment(ua.to_time, "HH:mm:ss").format("hh:mm A")} on ${moment(tripDateStr).format("DD-MM-YYYY")}`
                                ]
                            });
                        }
                    }
                }
            }
        }




        // Handle file uploads
        const images = request.files?.image;
        if (!images || images.length === 0) {
            return response.status(200).json({
                success: false,
                msg: `At least one image is required`
            });
        }
        const coverImage = request.files['coverImage'] ? request.files['coverImage'][0].filename : null;

        // Generate unique ID and current timestamp
        const random_id = await generateOTP(10);
        const currentTime = new Date();

        // Main trip insert query
        const InsertQuery = `INSERT INTO trip_master 
      (user_id, random_id, trip_image, advertisement_type, captain_name_english, 
      captain_name_arabic, contact_number, gender, country_id, trip_type_id, boat_id, 
      city_id, pickup_point, latitude, longitude, max_people, description_english, 
      description_arabic, idle_hours, coupon_discount, discount, trip_time, from_time, 
      to_time, minimum_hours, price_per_hour, trip_date, dates, free_to_cancel, createtime, 
      updatetime,destination_id) 
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

        const values = [
            user_id,
            random_id,
            coverImage,
            advertisement_type,
            captain_name_english,
            captain_name_arabic == null ? captain_name_english : captain_name_arabic,
            contact_number,
            gender,
            country_id,
            trip_type_id,
            boat_id,
            city_id,
            pickup_point,
            latitude,
            longitude,
            max_people,
            description_english,
            description_arabic,
            idle_hours,
            coupon_discount,
            discount,
            trip_time,
            dbFromTime,
            dbToTime,
            minimum_hours,
            price_per_hour,
            trip_date_type,
            trip_date,
            free_to_cancel,
            newTime,
            newTime,
            destination_id
        ];

        // Start database transaction
        connection.beginTransaction(async (beginErr) => {
            if (beginErr) {
                return response.status(200).json({
                    success: false,
                    msg: "Transaction failed to start",
                    error: beginErr.message
                });
            }

            try {
                // Insert main trip record
                connection.query(InsertQuery, values, async (error, resultInsert) => {
                    if (error) {
                        return connection.rollback(() => {
                            response.status(200).json({
                                success: false,
                                msg: error.message,
                                key: "1"
                            });
                        });
                    }

                    if (resultInsert.affectedRows === 0) {
                        return connection.rollback(() => {
                            response.status(200).json({
                                success: false,
                                msg: "Trip creation unsuccessful"
                            });
                        });
                    }

                    const trip_id = resultInsert.insertId;

                    // Insert into coupon_master if coupon_code exists
                    if (coupon_code) {
                        try {
                            await new Promise((resolve, reject) => {
                                const couponQuery = `
                    INSERT INTO coupon_master 
                        (trip_id, coupon_code, start_date, end_date, createtime, updatetime) 
                    VALUES (?, ?, ?, ?, NOW(), NOW())
                `;
                                connection.query(
                                    couponQuery,
                                    [trip_id, coupon_code, start_date, end_date],
                                    (err, res) => err ? reject(err) : resolve(res)
                                );
                            });
                        } catch (couponErr) {
                            return connection.rollback(() => {
                                response.status(200).json({
                                    success: false,
                                    msg: "Failed to insert coupon details",
                                    error: couponErr.message
                                });
                            });
                        }
                    }

                    if (trip_time == 0) {
                        try {
                            // pass parsed times to slot generation
                            const slotResult = await generateAndInsertSlots(trip_id, minimum_hours, idle_hours, dbFromTime, dbToTime, trip_date_type, trip_date);
                            if (!slotResult.success) {
                                return connection.rollback(() => {
                                    response.status(200).json({
                                        success: false,
                                        msg: languageMessage.slotError,
                                        error: [slotResult.error] || 'Slot generation failed'
                                    });
                                });
                            }
                        } catch (slotErr) {
                            return connection.rollback(() => {
                                response.status(200).json({
                                    success: false,
                                    msg: languageMessage.slotError,
                                    error: [slotErr.message]
                                });
                            });
                        }
                    } else if (trip_time == 1) {
                        try {
                            // fixed slot generation: use dbFromTime (parsed fixed_time)
                            const slotResult = await generateFixedSlots(trip_id, dbFromTime)
                            if (!slotResult.success) {
                                return connection.rollback(() => {
                                    response.status(200).json({
                                        success: false,
                                        msg: languageMessage.slotError,
                                        error: slotResult.error || 'Fixed slot generation failed'
                                    });
                                });
                            }
                        } catch (slotErr) {
                            return connection.rollback(() => {
                                response.status(200).json({
                                    success: false,
                                    msg: languageMessage.slotError,
                                    error: slotErr.message
                                });
                            });
                        }
                    }

                    try {
                        // Insert trip images
                        await Promise.all(images.map(img => {
                            return new Promise((resolve, reject) => {
                                connection.query(
                                    `INSERT INTO trip_image_master 
                  (trip_id, image, createtime, updatetime) 
                  VALUES (?,?,NOW(),NOW())`,
                                    [trip_id, img.filename],
                                    (err, res) => err ? reject(err) : resolve(res)
                                );
                            });
                        }));

                        const addonInsertPromises = [];
                        for (const [addonType, items] of Object.entries(addonSubCategories)) {
                            // 1. Filter only checked items
                            const checkedItems = items.filter(item => item.checkStatus == 1 || item.checked == 1);

                            // 2. Create a unique map to store the latest entry for each addon_id + subcategory_id combo
                            const uniqueMap = new Map();

                            checkedItems.forEach(item => {
                                const key = `${item.addon_id}_${item.addon_subcategory_id || item.item_id}`;
                                uniqueMap.set(key, {
                                    addon_id: parseInt(item.addon_id),
                                    addon_subcategory_id: parseInt(item.addon_subcategory_id || item.item_id),
                                    price: parseFloat(item.price) || 0
                                });
                            });

                            // 3. Insert unique items
                            for (const data of uniqueMap.values()) {
                                addonInsertPromises.push(
                                    new Promise((resolve, reject) => {
                                        connection.query(
                                            `INSERT INTO trip_addon_master 
                        (addon_id, addon_subcategory_id, trip_id, price, createtime, updatetime) 
                        VALUES (?, ?, ?, ?, NOW(), NOW())`,
                                            [data.addon_id, data.addon_subcategory_id, trip_id, data.price],
                                            (err, res) => err ? reject(err) : resolve(res)
                                        );
                                    })
                                );
                            }
                        }

                        await Promise.all(addonInsertPromises);

                        connection.commit((commitErr) => {
                            if (commitErr) {
                                return connection.rollback(() => {
                                    response.status(200).json({
                                        success: false,
                                        msg: "Transaction commit failed",
                                        error: commitErr.message
                                    });
                                });
                            }

                            return response.status(200).json({
                                success: true,
                                msg: ["Trip created successfully"],
                                trip_id: trip_id
                            });
                        });

                    } catch (insertError) {
                        connection.rollback(() => {
                            console.error("Error during insertions:", insertError);
                            response.status(200).json({
                                success: false,
                                msg: "Error during insertions",
                                error: insertError.message
                            });
                        });
                    }
                });
            } catch (transactionError) {
                connection.rollback(() => {
                    console.error("Transaction error:", transactionError);
                    response.status(200).json({
                        success: false,
                        msg: "Transaction failed",
                        error: transactionError.message
                    });
                });
            }
        });

    } catch (error) {
        console.error("Error:", error);
        response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message
        });
    }
};


// const generateAndInsertSlots = async (trip_id, minimum_hours, idle_hours, trip_open_time, trip_close_time, trip_date_type, trip_date) => {
//     return new Promise((resolve, reject) => {
//         try {
//             const finalTripDate = moment().format("YYYY-MM-DD");
//             let startTime = moment(`${finalTripDate} ${trip_open_time}`, "YYYY-MM-DD HH:mm:ss");
//             let endTime = moment(`${finalTripDate} ${trip_close_time}`, "YYYY-MM-DD HH:mm:ss");
//             if (endTime.isBefore(startTime)) {
//                 endTime.add(1, "day");
//             }
//             const slots = [];
//             while (startTime.clone().add(minimum_hours, "hours").isSameOrBefore(endTime)) {
//                 const slotStart = startTime.clone();
//                 const slotEnd = startTime.clone().add(minimum_hours, "hours");
//                 slots.push({
//                     trip_id,
//                     date: finalTripDate,
//                     date_type: trip_date_type,
//                     delete_flag: 0,
//                     createtime: moment().format("YYYY-MM-DD HH:mm:ss"),
//                     updatetime: moment().format("YYYY-MM-DD HH:mm:ss"),
//                     start_time: slotStart.format("HH:mm"),
//                     end_time: slotEnd.format("HH:mm")
//                 });
//                 startTime = slotEnd.clone().add(idle_hours, "hours");
//             }
//             if (slots.length === 0) {
//                 return resolve({ success: false, message: ["No valid slots created with the given parameters", "No valid slots created with the given parameters"], endTime: endTime, startTime: startTime });
//             }
//             const insertQuery = `INSERT INTO slot_master (trip_id, date, date_type, delete_flag, createtime, updatetime, start_time, end_time) VALUES ?`;

//             const values = slots.map(s => [s.trip_id, s.date, s.date_type, s.delete_flag, s.createtime, s.updatetime, s.start_time, s.end_time]);

//             connection.query(insertQuery, [values], (err, result) => {
//                 if (err) {
//                     return reject({ success: false, message: "Database error", error: err });
//                 }
//                 return resolve({ success: true, inserted: result.affectedRows, slots });
//             });
//         } catch (err) {
//             return reject({ success: false, message: "Internal server error", error: err.message });
//         }
//     });
// };



// const generateAndInsertAndDeleteSlots = async (trip_id, minimum_hours, idle_hours, trip_open_time, trip_close_time, trip_date_type, trip_date) => {
//     return new Promise((resolve, reject) => {
//         try {
//             const sqlDeleteSql = "DELETE FROM slot_master WHERE trip_id = ? AND delete_flag = 0";

//             connection.query(sqlDeleteSql, [trip_id], async (error, resultDelete) => {
//                 if (error) {
//                     return reject({
//                         success: false,
//                         message: "Failed to delete existing slots",
//                         error: error.message
//                     });
//                 }

//                 try {
//                     const finalTripDate = moment().format("YYYY-MM-DD");
//                     let startTime = moment(`${finalTripDate} ${trip_open_time}`, "YYYY-MM-DD HH:mm:ss");
//                     let endTime = moment(`${finalTripDate} ${trip_close_time}`, "YYYY-MM-DD HH:mm:ss");

//                     if (endTime.isBefore(startTime)) {
//                         endTime.add(1, "day");
//                     }

//                     const slots = [];

//                     while (startTime.clone().add(minimum_hours, "hours").isSameOrBefore(endTime)) {
//                         const slotStart = startTime.clone();
//                         const slotEnd = startTime.clone().add(minimum_hours, "hours");

//                         slots.push({
//                             trip_id,
//                             date: finalTripDate,
//                             date_type: trip_date_type,
//                             delete_flag: 0,
//                             createtime: moment().format("YYYY-MM-DD HH:mm:ss"),
//                             updatetime: moment().format("YYYY-MM-DD HH:mm:ss"),
//                             start_time: slotStart.format("HH:mm"),
//                             end_time: slotEnd.format("HH:mm")
//                         });

//                         startTime = slotEnd.clone().add(idle_hours, "hours");
//                     }

//                     if (slots.length === 0) {
//                         return resolve({
//                             success: false,
//                             message: ["No valid slots created with the given parameters"],
//                             details: { endTime: endTime.format(), startTime: startTime.format() }
//                         });
//                     }

//                     const insertQuery = `INSERT INTO slot_master (trip_id, date, date_type, delete_flag, createtime, updatetime, start_time, end_time) VALUES ?`;
//                     const values = slots.map(s => [s.trip_id, s.date, s.date_type, s.delete_flag, s.createtime, s.updatetime, s.start_time, s.end_time]);

//                     connection.query(insertQuery, [values], (err, result) => {
//                         if (err) {
//                             return reject({
//                                 success: false,
//                                 message: "Failed to insert slots",
//                                 error: err.message
//                             });
//                         }

//                         return resolve({
//                             success: true,
//                             inserted: result.affectedRows,
//                             slots: slots
//                         });
//                     });

//                 } catch (processingError) {
//                     return reject({
//                         success: false,
//                         message: "Error processing slot generation",
//                         error: processingError.message
//                     });
//                 }
//             });

//         } catch (err) {
//             return reject({
//                 success: false,
//                 message: "Internal server error in slot generation",
//                 error: err.message
//             });
//         }
//     });
// };


const generateAndInsertSlots = async (trip_id, minimum_hours, idle_hours, trip_open_time, trip_close_time, trip_date_type, trip_date) => {
    return new Promise((resolve, reject) => {
        try {
            const finalTripDate = moment().format("YYYY-MM-DD");
            let startTime = moment(`${finalTripDate} ${trip_open_time}`, "YYYY-MM-DD HH:mm:ss");
            let endTime = moment(`${finalTripDate} ${trip_close_time}`, "YYYY-MM-DD HH:mm:ss");

            if (endTime.isBefore(startTime)) {
                endTime.add(1, "day");
            }

            //  Check if available duration is enough for at least 1 slot
            const availableHours = endTime.diff(startTime, "hours");
            if (availableHours < minimum_hours) {
                return resolve({
                    success: false,
                    msg: [`Cannot create slots: minimum hour time or idle hour time should be less than Trip Time`, `Cannot create slots: minimum hour time or idle hour time should be less than Trip Time`]
                });
            }

            const slots = [];
            while (startTime.clone().add(minimum_hours, "hours").isSameOrBefore(endTime)) {
                const slotStart = startTime.clone();
                const slotEnd = startTime.clone().add(minimum_hours, "hours");

                slots.push({
                    trip_id,
                    date: finalTripDate,
                    date_type: trip_date_type,
                    delete_flag: 0,
                    createtime: moment().format("YYYY-MM-DD HH:mm:ss"),
                    updatetime: moment().format("YYYY-MM-DD HH:mm:ss"),
                    start_time: slotStart.format("HH:mm"),
                    end_time: slotEnd.format("HH:mm")
                });

                startTime = slotEnd.clone().add(idle_hours, "hours");
            }

            if (slots.length === 0) {
                return resolve({
                    success: false,
                    msg: ["No valid slots created with the given parameters"],
                    details: { availableHours, minimum_hours }
                });
            }

            const insertQuery = `INSERT INTO slot_master (trip_id, date, date_type, delete_flag, createtime, updatetime, start_time, end_time) VALUES ?`;
            const values = slots.map(s => [s.trip_id, s.date, s.date_type, s.delete_flag, s.createtime, s.updatetime, s.start_time, s.end_time]);

            connection.query(insertQuery, [values], (err, result) => {
                if (err) {
                    return reject({ success: false, msg: "Database error", error: err });
                }
                return resolve({ success: true, inserted: result.affectedRows, slots });
            });

        } catch (err) {
            return reject({ success: false, msg: "Internal server error", error: err.message });
        }
    });
};


// ------------------ Delete Old & Insert New Slots ------------------
const generateAndInsertAndDeleteSlots = async (trip_id, minimum_hours, idle_hours, trip_open_time, trip_close_time, trip_date_type, trip_date) => {
    return new Promise((resolve, reject) => {
        try {
            // const sqlDeleteSql = "DELETE FROM slot_master WHERE trip_id = ? AND delete_flag = 0";
            const sqlDeleteSql = "UPDATE slot_master SET delete_flag = 1 WHERE trip_id = ? AND delete_flag = 0";

            connection.query(sqlDeleteSql, [trip_id], async (error, resultDelete) => {
                if (error) {
                    return reject({
                        success: false,
                        msg: ["Failed to delete existing slots"],
                        error: error.message
                    });
                }

                try {
                    const finalTripDate = moment().format("YYYY-MM-DD");
                    let startTime = moment(`${finalTripDate} ${trip_open_time}`, "YYYY-MM-DD HH:mm:ss");
                    let endTime = moment(`${finalTripDate} ${trip_close_time}`, "YYYY-MM-DD HH:mm:ss");

                    if (endTime.isBefore(startTime)) {
                        endTime.add(1, "day");
                    }


                    const availableHours = endTime.diff(startTime, "hours");
                    if (availableHours < minimum_hours) {
                        return resolve({
                            success: false,
                            msg: [`Cannot create slots: minimum hour time or idle hour time should be less than Trip Time`, `Cannot create slots: minimum hour time or idle hour time should be less than Trip Time`]
                        });
                    }

                    const slots = [];
                    while (startTime.clone().add(minimum_hours, "hours").isSameOrBefore(endTime)) {
                        const slotStart = startTime.clone();
                        const slotEnd = startTime.clone().add(minimum_hours, "hours");

                        slots.push({
                            trip_id,
                            date: finalTripDate,
                            date_type: trip_date_type,
                            delete_flag: 0,
                            createtime: moment().format("YYYY-MM-DD HH:mm:ss"),
                            updatetime: moment().format("YYYY-MM-DD HH:mm:ss"),
                            start_time: slotStart.format("HH:mm"),
                            end_time: slotEnd.format("HH:mm")
                        });

                        startTime = slotEnd.clone().add(idle_hours, "hours");
                    }

                    if (slots.length === 0) {
                        return resolve({
                            success: false,
                            msg: ["No valid slots created with the given parameters"],
                            details: { availableHours, minimum_hours }
                        });
                    }

                    const insertQuery = `INSERT INTO slot_master (trip_id, date, date_type, delete_flag, createtime, updatetime, start_time, end_time) VALUES ?`;
                    const values = slots.map(s => [s.trip_id, s.date, s.date_type, s.delete_flag, s.createtime, s.updatetime, s.start_time, s.end_time]);

                    connection.query(insertQuery, [values], (err, result) => {
                        if (err) {
                            return reject({
                                success: false,
                                msg: ["Failed to insert slots"],
                                error: err.message
                            });
                        }

                        return resolve({
                            success: true,
                            inserted: result.affectedRows,
                            slots: slots
                        });
                    });

                } catch (processingError) {
                    return reject({
                        success: false,
                        msg: languageMessage.internalServerError,
                        error: processingError.message
                    });
                }
            });

        } catch (err) {
            return reject({
                success: false,
                msg: languageMessage.internalServerError,
                error: err.message
            });
        }
    });
};


const generateFixedSlots = async (trip_id, fixed_time) => {
    return new Promise((resolve, reject) => {
        try {
            const finalTripDate = moment().format("YYYY-MM-DD");
            let sql = `INSERT INTO slot_master (trip_id, date, start_time, end_time, createtime, updatetime) VALUES(?,?,?,?,NOW(),NOW())`
            connection.query(sql, [trip_id, finalTripDate, fixed_time, fixed_time], (err, result) => {
                if (err) {
                    return reject({ success: false, message: "Database error", error: err });
                }
                if (result.affectedRows === 0) {
                    return reject({ success: false, message: "No slots created" });
                }
                return resolve({ success: true, message: "Slots created successfully", inserted: result.affectedRows });
            })

        } catch (err) {
            return reject({ success: false, message: "Internal server error", error: err.message });
        }
    })
}

const generateAndDeleteFixedSlots = async (trip_id, fixed_time) => {
    return new Promise((resolve, reject) => {
        try {
            // var sqlDeleteSql = "DELETE FROM slot_master WHERE trip_id = ? AND delete_flag = 0";
            var sqlDeleteSql = "UPDATE slot_master SET delete_flag = 1 WHERE trip_id = ? AND delete_flag = 0";
            connection.query(sqlDeleteSql, [trip_id], async (error, resultDeletes) => {
                if (error) {
                    reject(error.message);
                }

                const finalTripDate = moment().format("YYYY-MM-DD");
                let sql = `INSERT INTO slot_master (trip_id, date, start_time, end_time, createtime, updatetime) VALUES(?,?,?,?,NOW(),NOW())`
                connection.query(sql, [trip_id, finalTripDate, fixed_time, fixed_time], (err, result) => {
                    if (err) {
                        return reject({ success: false, message: "Database error", error: err });
                    }
                    if (result.affectedRows === 0) {
                        return reject({ success: false, message: "No slots created" });
                    }
                    return resolve({ success: true, message: "Slots created successfully", inserted: result.affectedRows });
                })
            })

        } catch (err) {
            return reject({ success: false, message: "Internal server error", error: err.message });
        }
    })
}

// const getAllTrips = async (request, response) => {
//     const { user_id, user_type } = request.query; //user_type 2 = staff, 3 = owner
//     try {
//         if (!user_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
//         }
//         const result = await new Promise((resolve, reject) => {
//             const checkUserQuery = `SELECT user_id, owner_id, active_flag, user_type FROM user_master WHERE user_id = ? AND delete_flag = 0`;
//             connection.query(checkUserQuery, [user_id], (error, results) => {
//                 if (error) {
//                     reject(error.message)
//                 } else {
//                     resolve(results)
//                 }
//             });

//         })



//         //if user type 2, then fetch owner id
//         if (user_type == 2) {
//             const ownerData = await fetchOwner(user_id);
//             if (ownerData.owner_id) {
//                 let owner_id = ownerData.owner_id;
//             }
//         }

//         //if user type 3, then fetch all staff ids
//         else if (user_type == 3) {
//             const staffData = await fetchstaffIds(user_id);
//             let staff_ids = staffData.user_ids;
//         }


//         if (result.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
//         }
//         if (result[0].active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
//         }
//         let tripQuery = '';
//         if (result[0].user_type == 2) {
//             var owner_id = result[0].owner_id;
//             tripQuery = `SELECT tm.trip_id,tm.trip_image,tm.captain_name_english,tm.captain_name_arabic, tm.boat_id, tm.destination_id, tm.max_people, tm.pickup_point , tm.price_per_hour , bm.boat_name_english, tm.createtime FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id WHERE tm.delete_flag = 0 AND bm.delete_flag = 0  AND tm.user_id = ${owner_id} order by tm.trip_id desc`
//         }
//         if (result[0].user_type == 3) {
//             tripQuery = `SELECT tm.trip_id,tm.trip_image,tm.captain_name_english,tm.captain_name_arabic, tm.boat_id, tm.destination_id, tm.max_people,  tm.pickup_point , tm.price_per_hour , bm.boat_name_english, tm.createtime FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id WHERE tm.delete_flag = 0 AND bm.delete_flag = 0  AND tm.user_id = ${user_id} order by tm.trip_id desc`
//         }
//         let fetchAllTrip = await new Promise((resolve, reject) => {
//             connection.query(tripQuery, async (tripError, tripResult) => {
//                 if (tripError) {
//                     reject(tripError)
//                 }
//                 else {
//                     resolve(tripResult)
//                 }
//             })
//         });
//         if (fetchAllTrip.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_arr: "NA" })
//         }
//         let trip_arr = [];
//         for (let data of fetchAllTrip) {
//             trip_arr.push({
//                 trip_id: data.trip_id,
//                 trip_image: data.trip_image,
//                 boat_name_english: data.boat_name_english,
//                 captain_name: [data.captain_name_arabic, data.captain_name_arabic],
//                 destination_english: data.destination_english,
//                 pickup_point: data.pickup_point,
//                 max_people: data.max_people,
//                 price_per_hour: data.price_per_hour,
//                 destinaton: await getDestinatonData(data.destination_id),
//                 rating: await getTripAverageAndTotalRating(data.trip_id),
//                 createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
//             })
//         }
//         return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, trip_arr: trip_arr.length ? trip_arr : "NA" })
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
//     }
// }


const getAllTrips = async (request, response) => {
    const { user_id, user_type } = request.query; // user_type 2 = staff, 3 = owner

    try {
        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }


        if (!user_type) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_type'
            });
        }

        // 1. CHECK USER
        const result = await new Promise((resolve, reject) => {
            const checkUserQuery = `
                SELECT user_id, owner_id, active_flag, user_type 
                FROM user_master 
                WHERE user_id = ? AND delete_flag = 0
            `;
            connection.query(checkUserQuery, [user_id], (error, results) => {
                if (error) reject(error.message);
                else resolve(results);
            });
        });

        if (result.length == 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgUserNotFound
            });
        }

        if (result[0].active_flag == 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.accountdeactivated,
                active_status: 0
            });
        }

        // ============================================================
        // 2. BUILD LIST OF ALL USER IDS WHOSE TRIPS SHOULD BE SHOWN
        // ============================================================

        let finalUserIds = [];

        if (result[0].user_type == 2) {
            // STAFF
            const ownerData = await fetchOwner(user_id);
            finalUserIds = [user_id, ownerData.owner_id, ...ownerData.user_ids];
        }

        if (result[0].user_type == 3) {
            // OWNER
            const staffData = await fetchstaffIds(user_id);
            finalUserIds = [user_id, ...staffData.user_ids];
        }

        // REMOVE DUPLICATES
        finalUserIds = [...new Set(finalUserIds)];

        // ============================================================
        // 3. FETCH ALL TRIPS FOR ALL USER IDS (OWNER + STAFFS)
        // ============================================================

        const tripQuery = `
            SELECT 
                tm.trip_id, tm.trip_image, tm.captain_name_english, tm.captain_name_arabic, tm.pickup_point, tm.advertisement_type,
                tm.boat_id, tm.destination_id, tm.max_people, tm.pickup_point, c.city_name, c.city_name_arabic, tm.discount, tm.coupon_discount,
                tm.price_per_hour, bm.boat_name_english, tm.createtime
            FROM trip_master tm
            JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN city_master c ON c.city_id = tm.city_id
            WHERE tm.delete_flag = 0 
            AND bm.delete_flag = 0
            AND tm.user_id IN (?)
            ORDER BY tm.trip_id DESC
        `;

        const fetchAllTrip = await new Promise((resolve, reject) => {
            connection.query(tripQuery, [finalUserIds], (tripError, tripResult) => {
                if (tripError) reject(tripError);
                else resolve(tripResult);
            });
        });

        if (fetchAllTrip.length == 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgDataNotFound,
                trip_arr: "NA"
            });
        }

        // ============================================================
        // 4. FORMAT RESPONSE
        // ============================================================

        let trip_arr = [];

        for (let data of fetchAllTrip) {
            trip_arr.push({
                trip_id: data.trip_id,
                trip_image: data.trip_image,
                boat_name_english: data.boat_name_english,
                captain_name: [data.captain_name_arabic, data.captain_name_arabic],
                coupon_discount: data.coupon_discount,
                discount: data.discount,
                advertisement_type: data.advertisement_type,
                destination_english: data.destination_english,
                pickup_point: data.pickup_point,
                max_people: data.max_people,
                price_per_hour: data.price_per_hour,
                city_name: [data.city_name, data.city_name_arabic],
                destinaton: await getDestinatonData(data.destination_id),
                rating: await getTripAverageAndTotalRating(data.trip_id),
                createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
            });
        }

        return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            trip_arr: trip_arr.length ? trip_arr : "NA"
        });

    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
            key: '2'
        });
    }
};





async function getTripAverageAndTotalRating(trip_id) {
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


// function for fetch owner
async function fetchOwner(user_id) {
    return new Promise((resolve, reject) => {
        let checkUser = "SELECT owner_id FROM user_master WHERE user_id = ?";
        connection.query(checkUser, [user_id], async (error, info) => {
            if (error) {
                return reject(error);
            }
            if (info.length === 0) {
                return resolve({ owner_id: null, user_ids: [] });
            }
            const owner_id = info[0].owner_id;
            let fetchUsers = "SELECT user_id FROM user_master WHERE owner_id = ?";
            connection.query(fetchUsers, [owner_id], (error, users) => {
                if (error) {
                    return reject(error);
                }
                const user_ids = users.map(user => user.user_id);
                resolve({ owner_id, user_ids });
            });
        });
    });
}
// fetch all staff ids
async function fetchstaffIds(user_id) {
    return new Promise((resolve, reject) => {
        let fetchUsers = "SELECT user_id FROM user_master WHERE owner_id = ?";
        connection.query(fetchUsers, [user_id], (error, users) => {
            if (error) {
                return reject(error);
            }
            let owner_id = user_id;
            const user_ids = users.map(user => user.user_id);
            resolve({ owner_id, user_ids });
        });
    });
}
// edit trip details
// const editTrip = async (request, response) => {
//     const { trip_id, user_id, trip_name_english, trip_name_arabic, trip_name_french, trip_name_italian, trip_name_korean, advertisement_type, captain_name_english, captain_name_arabic, captain_name_french, captain_name_italian, captain_name_korean, contact_number, gender, country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, longitude, max_people, description_english, description_arabic, description_french, description_italian, description_korean, coupon_discount, discount, trip_time, from_time, to_time, price_per_hour, minimum_hours, idle_hours, trip_date, dates, destination_id, free_to_cancel, equipmentItem, equipmentQuantity, equipmentPrice, foodItem, foodQuantity, foodPrice, activityItem, activityQuantity, activityPrice } = request.body;
//     try {
//         const image = request.files ? request.files['image'] : null
//         const requiredFields = [
//             'trip_id', 'user_id', 'trip_name_english', 'trip_name_arabic', 'trip_name_french', 'trip_name_italian', 'trip_name_korean',
//             'advertisement_type', 'captain_name_english', 'captain_name_arabic', 'captain_name_french', 'captain_name_italian',
//             'captain_name_korean', 'contact_number', 'gender', 'country_id', 'trip_type_id', 'boat_id', 'city_id',
//             'pickup_point', 'latitude', 'longitude', 'max_people', 'description_english', 'description_arabic',
//             'description_french', 'description_italian', 'description_korean', 'idle_hours', 'coupon_discount', 'discount',
//             'trip_time', 'minimum_hours', 'price_per_hour', 'trip_date',
//             'destination_id', 'free_to_cancel', 'equipmentItem', 'equipmentQuantity', 'equipmentPrice', 'foodItem', 'foodQuantity', 'foodPrice', 'activityItem', 'activityQuantity', 'activityPrice'
//         ];
//         for (const field of requiredFields) {
//             if (!request.body[field]) {
//                 return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: field });
//             }
//         }
//         let CheckUser = await new Promise((resolve, reject) => {
//             let check = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//             connection.query(check, [user_id], async (error, result) => {
//                 if (error) {
//                     reject(error)
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         });
//         if (CheckUser.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
//         }
//         if (CheckUser[0].active_flag == 0) {
//             return response.status(200).json({ success: false,msg: languageMessage.accountdeactivated, active_status: 0  })
//         }
//         let CheckTrip = await new Promise((resolve, reject) => {
//             let check = "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
//             connection.query(check, [trip_id], async (error, result) => {
//                 if (error) {
//                     reject(error)
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         });
//         if (CheckTrip.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
//         }
//         let CheckTripName = await new Promise((resolve, reject) => {
//             let check = "SELECT trip_id, trip_name_english FROM trip_master WHERE trip_name_english = ? AND delete_flag = 0 AND trip_id != ?";
//             connection.query(check, [trip_name_english, trip_id], async (error, result) => {
//                 if (error) {
//                     reject(error)
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         });
//         if (CheckTripName.length > 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.TripNameAlready })
//         }
//         const random_id = await generateOTP(10)
//         let UpdateData = await new Promise((resolve, reject) => {
//             const UpdateQuery = "UPDATE `trip_master` SET  user_id = ?, random_id = ?, trip_name_english = ?, trip_name_arabic= ?, trip_name_french= ?, trip_name_italian = ?, trip_name_korean = ?, trip_image = ?, advertisement_type = ?, captain_name_english = ?, captain_name_arabic = ?, captain_name_french = ?, captain_name_italian = ?, captain_name_korean = ?, contact_number = ?, gender = ?, country_id = ?, trip_type_id = ?, boat_id = ?, city_id = ?, pickup_point = ?, latitude = ?, longitude = ?, max_people = ?, description_english = ?, description_arabic = ?, description_french = ?, description_italian = ?, description_korean = ?, idle_hours = ?, coupon_discount = ?, discount = ?, trip_time = ?, from_time = ?, to_time = ?, minimum_hours = ?, price_per_hour = ?, trip_date = ?, dates = ?,  destination_id = ?, free_to_cancel = ?, updatetime = ? WHERE trip_id = ? ";
//             let value = [user_id, random_id, trip_name_english, trip_name_arabic, trip_name_french, trip_name_italian, trip_name_korean, image[0].filename, advertisement_type, captain_name_english, captain_name_arabic, captain_name_french, captain_name_italian, captain_name_korean, contact_number, gender, country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, longitude, max_people, description_english, description_arabic, description_french, description_italian, description_korean, idle_hours, coupon_discount, discount, trip_time, from_time ? from_time : null, to_time ? to_time : null, minimum_hours, price_per_hour, trip_date, dates ? dates : null, destination_id, free_to_cancel, updatetime, trip_id]
//             connection.query(UpdateQuery, value, async (err, result) => {
//                 if (err) {
//                     reject(err)
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         });
//         await new Promise((resolve, reject) => {
//             let Delete = "DELETE FROM trip_image_master WHERE trip_id = ?";
//             connection.query(Delete, [trip_id], async (err, res) => {
//             })
//             let Insert = "INSERT INTO trip_image_master (trip_id, image, createtime , updatetime) VALUES (?,?,?,?)";
//             image.map((img) => {
//                 connection.query(Insert, [trip_id, img.filename, createtime, updatetime], async (err, res) => {
//                     if (err) {
//                         reject(err)
//                     }
//                     else {
//                         resolve(res)
//                     }
//                 })
//             })
//         })
//         const equipmentItemArr = equipmentItem.split(',')
//         const equipmentPriceArr = equipmentPrice.split(',')
//         const equipmentQuantityArr = equipmentQuantity.split(',')
//         const foodItemArr = foodItem.split(',')
//         const foodPriceArr = foodPrice.split(',')
//         const foodQuantityArr = foodQuantity.split(',')
//         const activityItemArr = activityItem.split(',')
//         const activityPriceArr = activityPrice.split(',')
//         const activityQuantityArr = activityQuantity.split(',')
//         if ((equipmentItemArr.length == equipmentPriceArr.length) && (equipmentQuantityArr.length == equipmentItemArr.length)) {
//             let Delete = "DELETE FROM trip_item_master WHERE trip_id = ? AND type = 0";
//             connection.query(Delete, [trip_id], async (err, res) => {
//             })
//             for (let i = 0; i < equipmentItemArr.length; i++) {
//                 await new Promise((resolve, reject) => {
//                     let Insert = "INSERT INTO trip_item_master (trip_id, type, item_id, quantity, price, createtime , updatetime) VALUES (?,?,?,?,?,?,?)";
//                     connection.query(Insert, [trip_id, 0, equipmentItemArr[i], equipmentQuantityArr[i], equipmentPriceArr[i], createtime, updatetime], async (err, res) => {
//                         if (err) {
//                             reject(err)
//                         }
//                         else {
//                             resolve(res)
//                         }
//                     })
//                 })
//             }
//         }
//         if ((foodItemArr.length == foodQuantityArr.length) && (foodItemArr.length == foodPriceArr.length)) {
//             let Delete = "DELETE FROM trip_item_master WHERE trip_id = ? AND type = 1";
//             connection.query(Delete, [trip_id], async (err, res) => {
//             })
//             for (let i = 0; i < foodItemArr.length; i++) {
//                 await new Promise((resolve, reject) => {
//                     let Insert = "INSERT INTO trip_item_master (trip_id, type, item_id, quantity, price, createtime , updatetime) VALUES (?,?,?,?,?,?,?)";
//                     connection.query(Insert, [trip_id, 1, foodItemArr[i], foodQuantityArr[i], foodPriceArr[i], createtime, updatetime], async (err, res) => {
//                         if (err) {
//                             reject(err)
//                         }
//                         else {
//                             resolve(res)
//                         }
//                     })
//                 })
//             }
//         }
//         if ((activityItemArr.length == activityPriceArr.length) && (activityItemArr.length == activityQuantityArr.length)) {
//             let Delete = "DELETE FROM trip_item_master WHERE trip_id = ? AND type = 2";
//             connection.query(Delete, [trip_id], async (err, res) => {
//             })
//             for (let i = 0; i < activityItemArr.length; i++) {
//                 await new Promise((resolve, reject) => {
//                     let Insert = "INSERT INTO trip_item_master (trip_id, type, item_id, quantity, price, createtime , updatetime) VALUES (?,?,?,?,?,?,?)";
//                     connection.query(Insert, [trip_id, 2, activityItemArr[i], activityQuantityArr[i], activityPriceArr[i], createtime, updatetime], async (err, res) => {
//                         if (err) {
//                             reject(err)
//                         }
//                         else {
//                             resolve(res)
//                         }
//                     })
//                 })
//             }
//         }
//         if (UpdateData.affectedRow > 0) {
//             return response.status(200).json({ success: true, msg: languageMessage.TripDetailsUpdated })
//         }
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
//     }
// }

//=============================================================

// edit trip new app api

//====================================

// const editTrip = async (request, response) => {
//     try {
//         const {
//             captain_name_english, trip_time, user_id, captain_name_arabic,
//             trip_close_time, trip_open_time, fixed_time, max_people,
//             contact_number, discount, coupon_discount, description_english,
//             gender, description_arabic, country_id, city_id, trip_type_id,
//             trip_date_type, advertisement_type, boat_id, pickup_point,
//             latitude, longitude, price_per_hour, minimum_hours, idle_hours,
//             free_to_cancel, trip_date, trip_id, delete_image_id, destination_id,
//             coupon_code, start_date, end_date
//         } = request.body;

//         // Convert times properly
//         let fromTime = null, toTime = null, fixedTimeFinal = null;

//         if (trip_time == 0) {
//             fromTime = trip_open_time
//                 ? moment(trip_open_time, ["hh:mm A", "HH:mm"]).format("HH:mm:ss")
//                 : null;
//             toTime = trip_close_time
//                 ? moment(trip_close_time, ["hh:mm A", "HH:mm"]).format("HH:mm:ss")
//                 : null;
//         } else if (trip_time == 1) {
//             fixedTimeFinal = fixed_time
//                 ? moment(fixed_time, ["hh:mm A", "HH:mm"]).format("HH:mm:ss")
//                 : null;
//         }

//         const images = request.files?.image;
//         const mainImage = request.files['coverImage'] ? request.files['coverImage'][0].filename : null;

//         let currentTripData = await new Promise((resolve, reject) => {
//             connection.query("SELECT trip_image FROM trip_master WHERE trip_id = ?", [trip_id], (error, results) => {
//                 if (error) reject(error);
//                 else resolve(results[0] ? results[0].trip_image : null);
//             });
//         });

//         const finalMainImage = mainImage || currentTripData;
//         const currentTime = new Date();

//         const UpdateQuery = `
//             UPDATE trip_master 
//             SET trip_image = ?, advertisement_type = ?, captain_name_english = ?, 
//                 captain_name_arabic = ?, contact_number = ?, gender = ?, country_id = ?, 
//                 trip_type_id = ?, boat_id = ?, city_id = ?, pickup_point = ?, latitude = ?, 
//                 longitude = ?, max_people = ?, description_english = ?, description_arabic = ?, 
//                 idle_hours = ?, coupon_discount = ?, discount = ?, trip_time = ?, from_time = ?, 
//                 to_time = ?, minimum_hours = ?, price_per_hour = ?, trip_date = ?, dates = ?, 
//                 free_to_cancel = ?, updatetime = ?, destination_id = ?  
//             WHERE trip_id = ? AND delete_flag = 0
//         `;

//         const values = [
//             finalMainImage, advertisement_type, captain_name_english, captain_name_arabic,
//             contact_number, gender, country_id, trip_type_id, boat_id, city_id,
//             pickup_point, latitude, longitude, max_people, description_english,
//             description_arabic, idle_hours, coupon_discount, discount, trip_time,
//             (trip_time == 0 ? fromTime : fixedTimeFinal),
//             (trip_time == 0 ? toTime : null),
//             minimum_hours, price_per_hour, trip_date_type, trip_date,
//             free_to_cancel, currentTime, destination_id, trip_id
//         ];

//         connection.beginTransaction(async (beginErr) => {
//             if (beginErr) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: beginErr.message });
//             }

//             try {
//                 connection.query(UpdateQuery, values, async (error, resultUpdate) => {
//                     if (error) {
//                         return connection.rollback(() => {
//                             response.status(200).json({ success: false, msg: error.message });
//                         });
//                     }

//                     if (resultUpdate.affectedRows === 0) {
//                         return connection.rollback(() => {
//                             response.status(200).json({ success: false, msg: languageMessage.tripNotFoundOrDeleted });
//                         });
//                     }

//                     // Handle coupon
//                     if (coupon_code) {
//                         const existingCoupon = await new Promise((resolve, reject) => {
//                             connection.query(
//                                 "SELECT coupon_id FROM coupon_master WHERE trip_id = ? AND delete_flag = 0 LIMIT 1",
//                                 [trip_id],
//                                 (err, res) => err ? reject(err) : resolve(res)
//                             );
//                         });

//                         if (existingCoupon.length > 0) {
//                             await new Promise((resolve, reject) => {
//                                 connection.query(
//                                     `UPDATE coupon_master SET coupon_code = ?, start_date = ?, end_date = ?, updatetime = NOW()
//                                      WHERE trip_id = ? AND delete_flag = 0`,
//                                     [coupon_code, start_date, end_date, trip_id],
//                                     (err, res) => err ? reject(err) : resolve(res)
//                                 );
//                             });
//                         } else {
//                             await new Promise((resolve, reject) => {
//                                 connection.query(
//                                     `INSERT INTO coupon_master (trip_id, coupon_code, start_date, end_date, createtime, updatetime) 
//                                      VALUES (?, ?, ?, ?, NOW(), NOW())`,
//                                     [trip_id, coupon_code, start_date, end_date],
//                                     (err, res) => err ? reject(err) : resolve(res)
//                                 );
//                             });
//                         }
//                     }




//                     if (trip_time == 0) {
//                         const slotResult = await generateAndInsertAndDeleteSlots(
//                             trip_id, minimum_hours, idle_hours, fromTime, toTime, trip_date_type, trip_date
//                         );
//                         if (!slotResult.success) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({ success: false, msg: slotResult.msg, error: slotResult.error });
//                             });
//                         }
//                     } else if (trip_time == 1) {
//                         const slotResult = await generateAndDeleteFixedSlots(trip_id, fixedTimeFinal);
//                         if (!slotResult.success) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({ success: false, msg: slotResult.message, error: slotResult.error });
//                             });
//                         }
//                     }

//                     if (trip_date) {
//                         const tripDatesArr = trip_date
//                             .split(",")
//                             .map(d => moment(d.trim(), "YYYY-MM-DD").format("YYYY-MM-DD"));

//                         for (const tripDateStr of tripDatesArr) {
//                             const unavs = await new Promise((resolve, reject) => {
//                                 const sql = `
//                 SELECT type, from_time, to_time 
//                 FROM unavailability_master 
//                 WHERE boat_id = ? AND date = ? AND delete_flag = 0
//             `;
//                                 connection.query(sql, [boat_id, tripDateStr], (err, res) =>
//                                     err ? reject(err) : resolve(res || [])
//                                 );
//                             });

//                             if (unavs.length > 0) {
//                                 for (const ua of unavs) {
//                                     // Case 1: full-day unavailability
//                                     if (parseInt(ua.type) === 0) {
//                                         return response.status(200).json({
//                                             success: false,
//                                             msg: [
//                                                 `Boat is already marked unavailable for the full day on ${moment(tripDateStr).format("DD-MM-YYYY")}`
//                                             ]
//                                         });
//                                     }

//                                     // Case 2: specific time unavailability
//                                     if (parseInt(ua.type) === 1 && ua.from_time && ua.to_time) {
//                                         return response.status(200).json({
//                                             success: false,
//                                             msg: [
//                                                 `Boat is already marked unavailable from ${moment(ua.from_time, "HH:mm:ss").format("hh:mm A")} to ${moment(ua.to_time, "HH:mm:ss").format("hh:mm A")} on ${moment(tripDateStr).format("DD-MM-YYYY")}`
//                                             ]
//                                         });
//                                     }
//                                 }
//                             }
//                         }
//                     }

//                     // ✅ Handle images
//                     if (images && images.length > 0) {
//                         await Promise.all(images.map(img => {
//                             return new Promise((resolve, reject) => {
//                                 connection.query(
//                                     `INSERT INTO trip_image_master (trip_id, image, createtime, updatetime) VALUES (?,?,NOW(),NOW())`,
//                                     [trip_id, img.filename],
//                                     (err, res) => err ? reject(err) : resolve(res)
//                                 );
//                             });
//                         }));
//                     }

//                     if (delete_image_id) {
//                         const imageIds = delete_image_id.split(',');
//                         await new Promise((resolve, reject) => {
//                             connection.query(
//                                 `UPDATE trip_image_master SET delete_flag = 1, updatetime = NOW() WHERE trip_image_id IN (?) AND delete_flag = 0`,
//                                 [imageIds],
//                                 (err, res) => err ? reject(err) : resolve(res)
//                             );
//                         });
//                     }

//                     connection.commit((commitErr) => {
//                         if (commitErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: commitErr.message });
//                             });
//                         }
//                         response.status(200).json({ success: true, msg: languageMessage.tripUpdateSuccess, trip_id });
//                     });
//                 });
//             } catch (transactionError) {
//                 connection.rollback(() => {
//                     response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: transactionError.message, key: 'transaction failed' });
//                 });
//             }
//         });

//     } catch (error) {
//         response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//     }
// };

const editTrip = async (request, response) => {
    try {
        const {
            captain_name_english, trip_time, user_id, captain_name_arabic,
            trip_close_time, trip_open_time, fixed_time, max_people,
            contact_number, discount, coupon_discount, description_english,
            gender, description_arabic, country_id, city_id, trip_type_id,
            trip_date_type, advertisement_type, boat_id, pickup_point,
            latitude, longitude, price_per_hour, minimum_hours, idle_hours,
            free_to_cancel, trip_date, trip_id, delete_image_id, destination_id,
            coupon_code, start_date, end_date
        } = request.body;

        // 🔹 ADDON LOGIC: Process addon fields from request
        const addonFields = {};
        const addonSubCategories = {};

        // Get all possible addon arrays from request (fields ending with _arr)
        const addonNames = Object.keys(request.body).filter(key =>
            key.endsWith('_arr') && key !== 'image'
        );

        // Process each addon field
        for (const addonName of addonNames) {
            try {
                addonFields[addonName] = Array.isArray(request.body[addonName])
                    ? request.body[addonName]
                    : JSON.parse(request.body[addonName]);

                // Store with base name (e.g., "food" from "food_arr")
                const baseName = addonName.replace('_arr', '');
                addonSubCategories[baseName] = addonFields[addonName];
            } catch (error) {
                return response.status(200).json({
                    success: false,
                    msg: `Invalid format for ${addonName}`,
                    error: error.message
                });
            }
        }

        // Convert times properly
        let fromTime = null, toTime = null, fixedTimeFinal = null;

        if (trip_time == 0) {
            fromTime = trip_open_time
                ? moment(trip_open_time, ["hh:mm A", "HH:mm"]).format("HH:mm:ss")
                : null;
            toTime = trip_close_time
                ? moment(trip_close_time, ["hh:mm A", "HH:mm"]).format("HH:mm:ss")
                : null;
        } else if (trip_time == 1) {
            fixedTimeFinal = fixed_time
                ? moment(fixed_time, ["hh:mm A", "HH:mm"]).format("HH:mm:ss")
                : null;
        }

        const images = request.files?.image;
        const mainImage = request.files['coverImage'] ? request.files['coverImage'][0].filename : null;

        let currentTripData = await new Promise((resolve, reject) => {
            connection.query("SELECT trip_image FROM trip_master WHERE trip_id = ?", [trip_id], (error, results) => {
                if (error) reject(error);
                else resolve(results[0] ? results[0].trip_image : null);
            });
        });

        const finalMainImage = mainImage || currentTripData;
        const currentTime = new Date();

        const UpdateQuery = `
            UPDATE trip_master 
            SET trip_image = ?, advertisement_type = ?, captain_name_english = ?, 
                captain_name_arabic = ?, contact_number = ?, gender = ?, country_id = ?, 
                trip_type_id = ?, boat_id = ?, city_id = ?, pickup_point = ?, latitude = ?, 
                longitude = ?, max_people = ?, description_english = ?, description_arabic = ?, 
                idle_hours = ?, coupon_discount = ?, discount = ?, trip_time = ?, from_time = ?, 
                to_time = ?, minimum_hours = ?, price_per_hour = ?, trip_date = ?, dates = ?, 
                free_to_cancel = ?, updatetime = ?, destination_id = ?  
            WHERE trip_id = ? AND delete_flag = 0
        `;

        const values = [
            finalMainImage, advertisement_type, captain_name_english, captain_name_arabic,
            contact_number, gender, country_id, trip_type_id, boat_id, city_id,
            pickup_point, latitude, longitude, max_people, description_english,
            description_arabic, idle_hours, coupon_discount, discount, trip_time,
            (trip_time == 0 ? fromTime : fixedTimeFinal),
            (trip_time == 0 ? toTime : null),
            minimum_hours, price_per_hour, trip_date_type, trip_date,
            free_to_cancel, currentTime, destination_id, trip_id
        ];

        connection.beginTransaction(async (beginErr) => {
            if (beginErr) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: beginErr.message });
            }

            try {
                connection.query(UpdateQuery, values, async (error, resultUpdate) => {
                    if (error) {
                        return connection.rollback(() => {
                            response.status(200).json({ success: false, msg: error.message });
                        });
                    }

                    if (resultUpdate.affectedRows === 0) {
                        return connection.rollback(() => {
                            response.status(200).json({ success: false, msg: languageMessage.tripNotFoundOrDeleted });
                        });
                    }

                    // Handle coupon
                    if (coupon_code) {
                        const existingCoupon = await new Promise((resolve, reject) => {
                            connection.query(
                                "SELECT coupon_id FROM coupon_master WHERE trip_id = ? AND delete_flag = 0 LIMIT 1",
                                [trip_id],
                                (err, res) => err ? reject(err) : resolve(res)
                            );
                        });

                        if (existingCoupon.length > 0) {
                            await new Promise((resolve, reject) => {
                                connection.query(
                                    `UPDATE coupon_master SET coupon_code = ?, start_date = ?, end_date = ?, updatetime = NOW()
                                     WHERE trip_id = ? AND delete_flag = 0`,
                                    [coupon_code, start_date, end_date, trip_id],
                                    (err, res) => err ? reject(err) : resolve(res)
                                );
                            });
                        } else {
                            await new Promise((resolve, reject) => {
                                connection.query(
                                    `INSERT INTO coupon_master (trip_id, coupon_code, start_date, end_date, createtime, updatetime) 
                                     VALUES (?, ?, ?, ?, NOW(), NOW())`,
                                    [trip_id, coupon_code, start_date, end_date],
                                    (err, res) => err ? reject(err) : resolve(res)
                                );
                            });
                        }
                    }

                    // Handle slots
                    if (trip_time == 0) {
                        const slotResult = await generateAndInsertAndDeleteSlots(
                            trip_id, minimum_hours, idle_hours, fromTime, toTime, trip_date_type, trip_date
                        );
                        if (!slotResult.success) {
                            return connection.rollback(() => {
                                response.status(200).json({ success: false, msg: slotResult.msg, error: slotResult.error });
                            });
                        }
                    } else if (trip_time == 1) {
                        const slotResult = await generateAndDeleteFixedSlots(trip_id, fixedTimeFinal);
                        if (!slotResult.success) {
                            return connection.rollback(() => {
                                response.status(200).json({ success: false, msg: slotResult.message, error: slotResult.error });
                            });
                        }
                    }

                    // Boat availability check
                    if (trip_date) {
                        const tripDatesArr = trip_date
                            .split(",")
                            .map(d => moment(d.trim(), "YYYY-MM-DD").format("YYYY-MM-DD"));

                        for (const tripDateStr of tripDatesArr) {
                            const unavs = await new Promise((resolve, reject) => {
                                const sql = `
                                    SELECT type, from_time, to_time 
                                    FROM unavailability_master 
                                    WHERE boat_id = ? AND date = ? AND delete_flag = 0
                                `;
                                connection.query(sql, [boat_id, tripDateStr], (err, res) =>
                                    err ? reject(err) : resolve(res || [])
                                );
                            });

                            if (unavs.length > 0) {
                                for (const ua of unavs) {
                                    // Case 1: full-day unavailability
                                    if (parseInt(ua.type) === 0) {
                                        return response.status(200).json({
                                            success: false,
                                            msg: [
                                                `Boat is already marked unavailable for the full day on ${moment(tripDateStr).format("DD-MM-YYYY")}`
                                            ]
                                        });
                                    }

                                    // Case 2: specific time unavailability
                                    if (parseInt(ua.type) === 1 && ua.from_time && ua.to_time) {
                                        return response.status(200).json({
                                            success: false,
                                            msg: [
                                                `Boat is already marked unavailable from ${moment(ua.from_time, "HH:mm:ss").format("hh:mm A")} to ${moment(ua.to_time, "HH:mm:ss").format("hh:mm A")} on ${moment(tripDateStr).format("DD-MM-YYYY")}`
                                            ]
                                        });
                                    }
                                }
                            }
                        }
                    }

                    // ✅ Handle images
                    if (images && images.length > 0) {
                        await Promise.all(images.map(img => {
                            return new Promise((resolve, reject) => {
                                connection.query(
                                    `INSERT INTO trip_image_master (trip_id, image, createtime, updatetime) VALUES (?,?,NOW(),NOW())`,
                                    [trip_id, img.filename],
                                    (err, res) => err ? reject(err) : resolve(res)
                                );
                            });
                        }));
                    }

                    if (delete_image_id) {
                        const imageIds = delete_image_id.split(',');
                        await new Promise((resolve, reject) => {
                            connection.query(
                                `UPDATE trip_image_master SET delete_flag = 1, updatetime = NOW() WHERE trip_image_id IN (?) AND delete_flag = 0`,
                                [imageIds],
                                (err, res) => err ? reject(err) : resolve(res)
                            );
                        });
                    }

                    // 🔹 ADDON LOGIC: Soft delete current addons and insert new ones
                    try {
                        // Soft delete all existing addons for this trip
                        await new Promise((resolve, reject) => {
                            connection.query(
                                `UPDATE trip_addon_master SET delete_flag = 1, updatetime = NOW() WHERE trip_id = ? AND delete_flag = 0`,
                                [trip_id],
                                (err, res) => err ? reject(err) : resolve(res)
                            );
                        });

                        // Insert new addons from the request
                        const addonInsertPromises = [];

                        for (const [addonType, items] of Object.entries(addonSubCategories)) {
                            // Filter only checked items
                            const checkedItems = items.filter(item => item.checkStatus == 1 || item.checked == 1);

                            // Create a unique map to store the latest entry for each addon_id + subcategory_id combo
                            const uniqueMap = new Map();

                            checkedItems.forEach(item => {
                                const key = `${item.addon_id}_${item.addon_subcategory_id || item.item_id}`;
                                uniqueMap.set(key, {
                                    addon_id: parseInt(item.addon_id),
                                    addon_subcategory_id: parseInt(item.addon_subcategory_id || item.item_id),
                                    price: parseFloat(item.price) || 0
                                });
                            });

                            // Insert unique items
                            for (const data of uniqueMap.values()) {
                                addonInsertPromises.push(
                                    new Promise((resolve, reject) => {
                                        connection.query(
                                            `INSERT INTO trip_addon_master 
                                            (addon_id, addon_subcategory_id, trip_id, price, createtime, updatetime) 
                                            VALUES (?, ?, ?, ?, NOW(), NOW())`,
                                            [data.addon_id, data.addon_subcategory_id, trip_id, data.price],
                                            (err, res) => err ? reject(err) : resolve(res)
                                        );
                                    })
                                );
                            }
                        }

                        // Wait for all addon inserts to complete
                        if (addonInsertPromises.length > 0) {
                            await Promise.all(addonInsertPromises);
                        }

                    } catch (addonError) {
                        return connection.rollback(() => {
                            response.status(200).json({
                                success: false,
                                msg: "Failed to process addon details",
                                error: addonError.message
                            });
                        });
                    }

                    connection.commit((commitErr) => {
                        if (commitErr) {
                            return connection.rollback(() => {
                                response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: commitErr.message });
                            });
                        }
                        response.status(200).json({ success: true, msg: languageMessage.tripUpdateSuccess, trip_id });
                    });
                });
            } catch (transactionError) {
                connection.rollback(() => {
                    response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: transactionError.message, key: 'transaction failed' });
                });
            }
        });

    } catch (error) {
        response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};


// const editTrip = async (request, response) => {
//     try {
//         const { captain_name_english, trip_time, user_id, captain_name_arabic, trip_close_time, trip_open_time, fixed_time, max_people, contact_number, discount, coupon_discount, description_english, gender, description_arabic, country_id, city_id, trip_type_id, trip_date_type, advertisement_type, boat_id, pickup_point, latitude, longitude, price_per_hour, minimum_hours, idle_hours, free_to_cancel, trip_date, trip_id, delete_image_id, destination_id, coupon_code, start_date, end_date } = request.body;

//         const addonFields = {};
//         const addonSubCategories = {};

//         // Get all possible addon arrays from request (fields ending with _arr)
//         const addonNames = Object.keys(request.body).filter(key =>
//             key.endsWith('_arr') && key !== 'image'
//         );

//         // Process each addon field
//         for (const addonName of addonNames) {
//             try {
//                 addonFields[addonName] = Array.isArray(request.body[addonName])
//                     ? request.body[addonName]
//                     : JSON.parse(request.body[addonName]);

//                 // Store with base name (e.g., "food" from "food_arr")
//                 const baseName = addonName.replace('_arr', '');
//                 addonSubCategories[baseName] = addonFields[addonName];
//             } catch (error) {
//                 return response.status(200).json({
//                     success: false,
//                     msg: `Invalid format for ${addonName}`,
//                     error: error.message
//                 });
//             }
//         }
//         const requiredFields = ["trip_id", "captain_name_english", "trip_time", "max_people", "contact_number", "gender", "country_id", "city_id", "trip_type_id", "trip_date_type", "advertisement_type", "boat_id", "pickup_point", "latitude", "longitude", "price_per_hour", "minimum_hours", "idle_hours", "free_to_cancel", "destination_id"];

//         for (let field of requiredFields) {
//             if (!request.body[field]) {
//                 return response.status(200).json({ success: false, message: `${field} is required`, data: request.body });
//             }
//         }




//         if (trip_time === 0) {
//             if (!trip_close_time) return response.status(200).json({
//                 success: false,
//                 msg: languageMessage.closeTimeIsRequired
//             });
//             if (!trip_open_time) return response.status(200).json({
//                 success: false,
//                 msg: languageMessage.openTimeIsRequired
//             });
//         } else if (trip_time === 1) {
//             if (!fixed_time) return response.status(200).json({
//                 success: false,
//                 msg: languageMessage.fixedTimeIsRequired
//             });
//         }

//         if (trip_date_type === 1 && !trip_date) {
//             return response.status(200).json({
//                 success: false,
//                 msg: languageMessage.tripDateRequired
//             });
//         }


//         // Boat availability check before updating trip
//         if (trip_date) {
//             const givenDate = moment(trip_date, "YYYY-MM-DD");
//             const dayOfWeek = givenDate.day(); // 0=Sun, 5=Fri, 6=Sat

//             const trips = await new Promise((resolve, reject) => {
//                 const sql = `
//                     SELECT trip_date, dates 
//                     FROM trip_master 
//                     WHERE boat_id = ? 
//                       AND trip_id != ?   
//                       AND delete_flag = 0
//                 `;
//                 connection.query(sql, [boat_id, trip_id], (err, result) => {
//                     if (err) reject(err);
//                     else resolve(result);
//                 });
//             });

//             let isAvailable = true;

//             for (const trip of trips) {
//                 if (trip.trip_date == 0) {
//                     // All-day trip → unavailable
//                     isAvailable = false;
//                     break;
//                 } else if (trip.trip_date == 1) {
//                     // Specific dates
//                     if (trip.dates) {
//                         const tripDates = trip.dates.split(",").map(d => d.trim());
//                         if (tripDates.includes(trip_date)) {
//                             isAvailable = false;
//                             break;
//                         }
//                     }
//                 } else if (trip.trip_date == 3) {
//                     // Weekends only
//                     if (dayOfWeek == 0 || dayOfWeek == 5 || dayOfWeek == 6) {
//                         isAvailable = false;
//                         break;
//                     }
//                 }
//             }

//             if (!isAvailable) {
//                 return response.status(200).json({
//                     success: false,
//                     message: `Boat with ID ${boat_id} is not available on preferred date ${trip_date}`
//                 });
//             }
//         }


//         const images = request.files?.image;
//         const mainImage = request.files['coverImage'] ? request.files['coverImage'][0].filename : null;

//         let currentTripData = await new Promise((resolve, reject) => {
//             connection.query("SELECT trip_image FROM trip_master WHERE trip_id = ?", [trip_id], (error, results) => {
//                 if (error) reject(error);
//                 else resolve(results[0] ? results[0].trip_image : null);
//             });
//         });

//         const finalMainImage = mainImage || currentTripData;
//         const currentTime = new Date();
//         const UpdateQuery = `UPDATE trip_master SET trip_image = ?, advertisement_type = ?, captain_name_english = ?, captain_name_arabic = ?, contact_number = ?, gender = ?, country_id = ?, trip_type_id = ?, boat_id = ?, city_id = ?, pickup_point = ?, latitude = ?, longitude = ?, max_people = ?, description_english = ?, description_arabic = ?, idle_hours = ?, coupon_discount = ?, discount = ?, trip_time = ?, from_time = ?, to_time = ?, minimum_hours = ?, price_per_hour = ?, trip_date = ?, dates = ?, free_to_cancel = ?, updatetime = ?,destination_id = ?  WHERE trip_id = ? AND delete_flag = 0`;
//         const values = [];

//         values.push(finalMainImage, advertisement_type, captain_name_english, captain_name_arabic, contact_number, gender, country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, longitude, max_people, description_english, description_arabic, idle_hours, coupon_discount, discount, trip_time, (trip_time == 0 ? trip_open_time : fixed_time), trip_close_time, minimum_hours, price_per_hour, trip_date_type, trip_date, free_to_cancel, currentTime, destination_id, trip_id);

//         connection.beginTransaction(async (beginErr) => {
//             if (beginErr) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: beginErr.message });
//             }

//             try {
//                 connection.query(UpdateQuery, values, async (error, resultUpdate) => {
//                     if (error) {
//                         return connection.rollback(() => {
//                             response.status(200).json({ success: false, message: error.message });
//                         });
//                     }

//                     if (resultUpdate.affectedRows === 0) {
//                         return connection.rollback(() => {
//                             response.status(200).json({ success: false, msg: languageMessage.tripNotFoundOrDeleted });
//                         });
//                     }

//                     // 🔹 Handle coupon_master update/insert
//                     if (coupon_code) {
//                         try {
//                             const existingCoupon = await new Promise((resolve, reject) => {
//                                 connection.query(
//                                     "SELECT coupon_id FROM coupon_master WHERE trip_id = ? AND delete_flag = 0 LIMIT 1",
//                                     [trip_id],
//                                     (err, res) => err ? reject(err) : resolve(res)
//                                 );
//                             });

//                             if (existingCoupon.length > 0) {
//                                 // ✅ Update coupon
//                                 await new Promise((resolve, reject) => {
//                                     const updateCouponQuery = `
//                         UPDATE coupon_master 
//                         SET coupon_code = ?, start_date = ?, end_date = ?, updatetime = NOW() 
//                         WHERE trip_id = ? AND delete_flag = 0
//                     `;
//                                     connection.query(
//                                         updateCouponQuery,
//                                         [coupon_code, start_date, end_date, trip_id],
//                                         (err, res) => err ? reject(err) : resolve(res)
//                                     );
//                                 });
//                             } else {
//                                 // ✅ Insert new coupon
//                                 await new Promise((resolve, reject) => {
//                                     const insertCouponQuery = `
//                         INSERT INTO coupon_master (trip_id, coupon_code, start_date, end_date, createtime, updatetime) 
//                         VALUES (?, ?, ?, ?, NOW(), NOW())
//                     `;
//                                     connection.query(
//                                         insertCouponQuery,
//                                         [trip_id, coupon_code, start_date, end_date],
//                                         (err, res) => err ? reject(err) : resolve(res)
//                                     );
//                                 });
//                             }
//                         } catch (couponErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({
//                                     success: false,
//                                     message: "Failed to process coupon details",
//                                     error: couponErr.message
//                                 });
//                             });
//                         }
//                     }

//                     // Replace the existing slot generation block with this:
//                     if (trip_time == 0) {
//                         try {
//                             const slotResult = await generateAndInsertAndDeleteSlots(
//                                 trip_id,
//                                 minimum_hours,
//                                 idle_hours,
//                                 trip_open_time,
//                                 trip_close_time,
//                                 trip_date_type,
//                                 trip_date
//                             );

//                             if (!slotResult.success) {
//                                 return connection.rollback(() => {
//                                     response.status(200).json({
//                                         success: false,
//                                         msg: slotResult.message || languageMessage.slotError,
//                                         error: slotResult.error || 'Slot generation failed'
//                                     });
//                                 });
//                             }

//                         } catch (slotErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({
//                                     success: false,
//                                     msg: languageMessage.slotError,
//                                     error: slotErr.message || slotErr.error || 'Unknown slot error'
//                                 });
//                             });
//                         }
//                     }



//                     if (trip_time == 1) {
//                         try {
//                             const slotResult = await generateAndDeleteFixedSlots(trip_id, trip_open_time)
//                             if (!slotResult.success) {
//                                 return connection.rollback(() => {
//                                     response.status(200).json({
//                                         success: false,
//                                         msg: languageMessage.slotError,
//                                         error: slotErr.message
//                                     });
//                                 });
//                             };
//                         } catch (slotErr) {
//                             return connection.rollback(() => {
//                                 response.status(200).json({
//                                     success: false,
//                                     msg: languageMessage.slotError,
//                                     error: slotErr.message
//                                 });
//                             });
//                         }
//                     }


//                     try {
//                         if (images && images.length > 0) {
//                             await Promise.all(images.map(img => {
//                                 return new Promise((resolve, reject) => {
//                                     connection.query(`INSERT INTO trip_image_master (trip_id, image, createtime, updatetime) VALUES (?,?,NOW(),NOW())`, [trip_id, img.filename], (err, res) => err ? reject(err) : resolve(res));
//                                 });
//                             }));
//                         }

//                         await new Promise((resolve, reject) => {
//                             connection.query(`UPDATE trip_addon_master SET delete_flag = 1, updatetime = NOW() WHERE trip_id = ? AND delete_flag = 0`, [trip_id],
//                                 (err, res) => err ? reject(err) : resolve(res));
//                         });

//                         if (delete_image_id) {
//                             await new Promise((resolve, reject) => {
//                                 const imageIds = delete_image_id.split(',');
//                                 connection.query(`UPDATE trip_image_master SET delete_flag = 1, updatetime = NOW() WHERE trip_image_id IN (?) AND delete_flag = 0`, [imageIds],
//                                     (err, res) => err ? reject(err) : resolve(res));
//                             });
//                         }


//                         // const addonInsertPromises = [];
//                         // const checkedAddons = [];

//                         // for (const [addonType, items] of Object.entries(addonSubCategories)) {
//                         //   const itemsArray = Array.isArray(items) ? items : [];

//                         //   for (const item of itemsArray) {
//                         //     const isChecked = item.checkStatus === 1;
//                         //     const hasValidPrice = item.price > 0;

//                         //     if (isChecked && hasValidPrice) {
//                         //       checkedAddons.push(item);
//                         //       addonInsertPromises.push(
//                         //         new Promise((resolve, reject) => {
//                         //           connection.query(`INSERT INTO trip_addon_master (addon_id, addon_subcategory_id, trip_id, price, createtime, updatetime, delete_flag) VALUES (?, ?, ?, ?, NOW(), NOW(), 0)`,[item.addon_id || 0,item.addon_subcategory_id,trip_id,item.price],(err, res) => err ? reject(err) : resolve(res));
//                         //         }));
//                         //     }
//                         //   }
//                         // }

//                         // if (checkedAddons.length > 0) {
//                         //   await Promise.all(addonInsertPromises);
//                         // }

//                         const addonInsertPromises = [];
//                         for (const [addonType, items] of Object.entries(addonSubCategories)) {
//                             // 1. Filter only checked items
//                             const checkedItems = items.filter(item => item.checkStatus == 1 || item.checked == 1);

//                             // 2. Create a unique map to store the latest entry for each addon_id + subcategory_id combo
//                             const uniqueMap = new Map();

//                             checkedItems.forEach(item => {
//                                 const key = `${item.addon_id}_${item.addon_subcategory_id || item.item_id}`;
//                                 uniqueMap.set(key, {
//                                     addon_id: parseInt(item.addon_id),
//                                     addon_subcategory_id: parseInt(item.addon_subcategory_id || item.item_id),
//                                     price: parseFloat(item.price) || 0
//                                 });
//                             });

//                             // 3. Insert unique items
//                             for (const data of uniqueMap.values()) {
//                                 addonInsertPromises.push(
//                                     new Promise((resolve, reject) => {
//                                         connection.query(
//                                             `INSERT INTO trip_addon_master 
//                         (addon_id, addon_subcategory_id, trip_id, price, createtime, updatetime) 
//                         VALUES (?, ?, ?, ?, NOW(), NOW())`,
//                                             [data.addon_id, data.addon_subcategory_id, trip_id, data.price],
//                                             (err, res) => err ? reject(err) : resolve(res)
//                                         );
//                                     })
//                                 );
//                             }
//                         }


//                         await Promise.all(addonInsertPromises);

//                         connection.commit((commitErr) => {
//                             if (commitErr) {
//                                 return connection.rollback(() => {
//                                     response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: commitErr.message });
//                                 });
//                             }

//                             response.status(200).json({ success: true, msg: languageMessage.tripUpdateSuccess, trip_id: trip_id });
//                         });

//                     } catch (updateError) {
//                         connection.rollback(() => {
//                             response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: updateError.message, key: 'error updating trip' });
//                         });
//                     }
//                 });
//             } catch (transactionError) {
//                 connection.rollback(() => {
//                     response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: transactionError.message, key: 'transaction failed' });
//                 });
//             }
//         });

//     } catch (error) {
//         response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//     }
// };




const viewTripDetails = async (request, response) => {
    const { trip_id } = request.query;

    try {
        if (!trip_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'trip_id' })
        }

        let CheckTrip = await new Promise((resolve, reject) => {
            let check = "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
            connection.query(check, [trip_id], async (error, result) => {
                if (error) {
                    reject(error)
                } else {
                    resolve(result)
                }
            })
        });

        if (CheckTrip.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }

        let ViewTrip = await new Promise((resolve, reject) => {
            let tripQuery = `SELECT 
                tm.trip_type_id, tm.trip_id, tm.country_id, tm.city_id, tm.user_id, 
                tm.trip_name_english, tm.trip_image, tm.advertisement_type, 
                tm.captain_name_english, tm.captain_name_arabic, tm.contact_number, 
                tm.description_arabic, tm.gender, tm.country_id, tm.trip_type_id, 
                tm.boat_id, tm.city_id, tm.pickup_point, tm.max_people, tm.latitude, tm.longitude,
                tm.description_english, tm.coupon_discount, tm.discount, tm.trip_time, 
                tm.from_time, tm.fixed_time, tm.to_time, tm.price_per_hour, tm.minimum_hours, 
                tm.idle_hours, tm.trip_date, tm.dates, tm.destination_id, tm.free_to_cancel,
                tm.createtime, 
                cm.country_name, cm.country_name_arabic, ci.city_name, ci.city_name_arabic,
                ttm.name_english AS trip_type_name, 
                bm.boat_capacity,
                bm.boat_name_english
            FROM trip_master tm 
            JOIN country_master cm ON tm.country_id = cm.country_id 
            JOIN city_master ci ON tm.city_id = ci.city_id 
            JOIN boat_master bm ON tm.boat_id = bm.boat_id 
            JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id 
            WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
            connection.query(tripQuery, [trip_id], async (error, result) => {
                if (error) {
                    reject(error)
                } else {
                    resolve(result)
                }
            })
        });

        if (ViewTrip.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_arr: [] })
        }

        let getCoupon = await new Promise((resolve, reject) => {
            let getSql = "SELECT coupon_id, start_date, end_date, coupon_code FROM coupon_master WHERE trip_id = ? AND delete_flag = 0"
            connection.query(getSql, [trip_id], (err, res) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(res)
                }
            })
        })

        let tripAddons = await new Promise((resolve, reject) => {
            let addonQuery = `SELECT 
                tam.trip_addon_id, 
                tam.addon_id, 
                tam.addon_subcategory_id, 
                tam.trip_id, 
                tam.price, 
                tam.createtime,
                am.addon_name,
                asm.sub_category_name
            FROM trip_addon_master tam
            LEFT JOIN addon_master am ON tam.addon_id = am.addon_id
            LEFT JOIN addon_subcategory_master asm ON tam.addon_subcategory_id = asm.addon_subcategory_id
            WHERE tam.trip_id = ? AND tam.delete_flag = 0`;
            connection.query(addonQuery, [trip_id], async (error, result) => {
                if (error) {
                    reject(error)
                } else {
                    resolve(result)
                }
            })
        });

        let tripImages = await new Promise((resolve, reject) => {
            let imageQuery = "SELECT trip_image_id , image FROM trip_image_master WHERE trip_id = ? AND delete_flag = 0";
            connection.query(imageQuery, [trip_id], async (error, result) => {
                if (error) {
                    reject(error)
                } else {
                    resolve(result)
                }
            })
        });

        let data = ViewTrip[0];
        let trip_arr = [];

        // Custom activity transformation
        let activityData = await getTripActivity(data.trip_type_id);
        let activity = [
            {
                english: [activityData.map(a => a.name_english).join(", ")],
                arabic: [activityData.map(a => a.name_arabic).join(", ")]
            }
        ];

        trip_arr.push({
            user_id: data.user_id,
            trip_id: data.trip_id,
            trip_name_arabic: data.trip_name_arabic,
            trip_image: data.trip_image,
            advertisement_type: data.advertisement_type,
            advertisement_type_label: "0 = private , 1 = public",
            captain_name_english: data.captain_name_english,
            captain_name_arabic: data.captain_name_arabic,
            contact_number: data.contact_number,
            gender: data.gender,
            gender_label: "0 = male , 1 = female , 2 = other",
            pickup_point: data.pickup_point,
            max_people: data.max_people,
            description_english: data.description_english,
            description_arabic: data.description_arabic,
            discount: data.discount,
            coupon_discount: data.coupon_discount,
            coupon_code: getCoupon.length > 0 ? getCoupon[0].coupon_code : null,
            coupon_start_date: getCoupon.length > 0 ? moment(getCoupon[0].start_date).format("YYYY-MM-DD") : "NA",
            coupon_end_date: getCoupon.length > 0 ? moment(getCoupon[0].end_date).format("YYYY-MM-DD") : "NA",
            trip_time: data.trip_time,
            trip_time_label: "0 = open time , 1 = fixed time",
            // from_time: (data.from_time != "00:00:00") ? moment(data.from_time, "HH:mm:ss").format("hh:mm A") : "NA",
            // to_time: (data.to_time != "00:00:00") ? moment(data.to_time, "HH:mm:ss").format("hh:mm A") : "NA",
            // fixed_time: (data.from_time != "00:00:00") ? moment(data.from_time, "HH:mm:ss").format("hh:mm A") : "NA",
            from_time: data.from_time
                ? moment(data.from_time, "HH:mm:ss").format("hh:mm A")
                : "NA",

            to_time: data.to_time
                ? moment(data.to_time, "HH:mm:ss").format("hh:mm A")
                : "NA",

            fixed_time: data.fixed_time
                ? moment(data.fixed_time, "HH:mm:ss").format("hh:mm A")
                : "NA",

            price_per_hour: data.price_per_hour,
            minimum_hours: data.minimum_hours,
            idle_hours: data.idle_hours,
            trip_date: data.trip_date,
            dates: data.dates,
            free_to_cancel: data.free_to_cancel,
            country_id: data.country_id,
            city_id: data.city_id,
            boat_id: data.boat_id,
            latitude: data.latitude,
            longitude: data.longitude,
            destination_id: data.destination_id,
            trip_type_id: data.trip_type_id,
            boat_capacity: data.boat_capacity,
            country_name: [data.country_name, data.country_name_arabic],
            city_name: [data.city_name, data.city_name_arabic],
            trip_type_name: data.trip_type_name,
            boat_name_english: data.boat_name_english,
            description_english: data.description_english,
            createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
            tripImages: tripImages ? tripImages : 'NA',
            destinaton: await getDestinatonData(data.destination_id),
            activity: activity,
            activity_ids: data.trip_type_id.split(',').map(id => id.trim()).join(','),
            addons: tripAddons.map(addon => ({
                trip_addon_id: addon.trip_addon_id,
                addon_id: addon.addon_id,
                addon_subcategory_id: addon.addon_subcategory_id,
                trip_id: addon.trip_id,
                price: addon.price,
                createtime: moment(addon.createtime).format("DD-MM-YYYY hh:ss A"),
                addon_name: addon.addon_name,
                sub_category_name: addon.sub_category_name
            }))
        });

        return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            trip_arr: trip_arr
        });
    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
            key: '2'
        })
    }
};


// delete trip
const deleteTrip = async (request, response) => {
    const { trip_id } = request.body;
    try {
        if (!trip_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'trip_id' })
        }
        let CheckTrip = await new Promise((resolve, reject) => {
            let check = "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
            connection.query(check, [trip_id], async (error, result) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(result)
                }
            })
        });
        if (CheckTrip.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        let DeleteTrip = await new Promise((resolve, reject) => {
            let Query = "UPDATE trip_master SET delete_flag = 1 WHERE trip_id = ? ";
            connection.query(Query, [trip_id], async (error, result) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(result)
                }
            })
        });
        if (DeleteTrip.affectedRow == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.tripDeleteError })
        }
        return response.status(200).json({ success: true, msg: languageMessage.tripDeletesuccessfully })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
async function getEquipmentData(item_id, quantity, price) {
    return new Promise((resolve, reject) => {
        var sqlSelect = "SELECT equipment_id, equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, delete_flag, createtime, updatetime, mysqltime FROM equipment_master WHERE equipment_id = ? AND delete_flag = 0";
        connection.query(sqlSelect, [item_id], async (error, result) => {
            if (error) {
                reject(error.message)
            }
            else {
                var equipment_arr = [];
                if (result.length > 0) {
                    equipment_arr.push({
                        equipment_id: result[0].equipment_id,
                        equipment_english: result[0].equipment_english,
                        quantity: quantity,
                        price: price
                    })
                    resolve(equipment_arr.length > 0 ? equipment_arr[0] : "NA")
                } else {
                    resolve("NA")
                }
            }
        })
    })
}
async function getFoodData(item_id, quantity, price) {
    return new Promise((resolve, reject) => {
        var sqlSelect = "SELECT food_sub_category_id, food_sub_category_english FROM food_sub_category_master WHERE food_sub_category_id = ? AND delete_flag = 0";
        connection.query(sqlSelect, [item_id], async (error, result) => {
            if (error) {
                reject(error.message)
            }
            else {
                var food_arr = [];
                if (result.length > 0) {
                    food_arr.push({
                        food_sub_category_id: result[0].food_sub_category_id,
                        food_sub_category_english: result[0].food_sub_category_english,
                        quantity: quantity,
                        price: price
                    })
                    resolve(food_arr.length > 0 ? food_arr[0] : "NA")
                } else {
                    resolve("NA")
                }
            }
        })
    })
}
async function getActivityData(item_id, quantity, price) {
    return new Promise((resolve, reject) => {
        var sqlSelect = "SELECT activity_id, activity_english FROM activity_master WHERE activity_id = ? AND delete_flag = 0";
        connection.query(sqlSelect, [item_id], async (error, result) => {
            if (error) {
                reject(error.message)
            }
            else {
                var activity_arr = [];
                if (result.length > 0) {
                    activity_arr.push({
                        activity_id: result[0].activity_id,
                        activity_english: result[0].activity_english,
                        quantity: quantity,
                        price: price
                    })
                    resolve(activity_arr.length > 0 ? activity_arr[0] : "NA")
                } else {
                    resolve("NA")
                }
            }
        })
    })
}
// add boat unavailability
// const addUnavailability = async (request, response) => {
//     const { user_id, date, select_all, boat_ids, type, from_time, to_time } = request.body;
//     try {
//         if (!user_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
//         }
//         if (!date) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'date' });
//         }
//         // if (!boat_type) {
//         //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_type' });
//         // }
//         if (select_all === undefined || select_all === null) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'select_all' });
//         }
//         if (!boat_ids && select_all == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_ids' });
//         }
//         if (!type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'type' });
//         }
//         if (type == 1) {
//             if (!from_time) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'from_time' });
//             if (!to_time) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'to_time' });
//         }
//         const CheckUser = await new Promise((resolve, reject) => {
//             const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//             connection.query(query, [user_id], (error, result) => {
//                 if (error) reject(error);
//                 else resolve(result);
//             });
//         });
//         if (CheckUser.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
//         }
//         if (CheckUser[0].active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
//         }
//         // let boatList = [];
//         // if (select_all == 1) {
//         //     boatList = await new Promise((resolve, reject) => {
//         //         const query = "SELECT boat_id FROM boat_master WHERE delete_flag = 0 AND ";
//         //         connection.query(query, (error, result) => {
//         //             if (error) reject(error);
//         //             else {
//         //                 if (result.length > 0) {
//         //                     for (var id of result) {
//         //                         const InsertQuery = "INSERT INTO unavailability_master(user_id, boat_type,date, boat_id, type, from_time, to_time) VALUES(?,?,?,?,?,?,?)";
//         //                         connection.query(InsertQuery, [user_id,boat_type, date, id.boat_id, type, from_time, to_time], (err, res) => {
//         //                             if (err) reject(err);
//         //                             else resolve(res);
//         //                         });
//         //                     }
//         //                 }
//         //             };
//         //         });
//         //     });
//         // } else {
//         const boatList = boat_ids.split(',');
//         await Promise.all(
//             boatList.map((boat_id) => {
//                 return new Promise((resolve, reject) => {
//                     const InsertQuery = "INSERT INTO unavailability_master(user_id,boat_type, date, boat_id, type, from_time, to_time) VALUES(?,?,?,?,?,?,?)";
//                     connection.query(InsertQuery, [user_id, select_all, date, boat_id.trim(), type, from_time, to_time], (err, res) => {
//                         if (err) reject(err);
//                         else resolve(res);
//                     });
//                 });
//             })
//         );
//         // }
//         return response.status(200).json({ success: true, msg: languageMessage.BoatUnavailability });
//     } catch (error) {
//         console.error("Error:", error);
//         return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//     }
// };

async function fetchBoats(boat_id) {
    return new Promise((resolve, reject) => {
        const sql = "SELECT boat_id, boat_name_english FROM boat_master WHERE boat_id = ? AND delete_flag = 0";
        connection.query(sql, [boat_id], (err, res) => {
            if (err) {
                reject(err); // reject on error
            } else if (res.length > 0) {
                resolve(res[0].boat_name_english); // return name
            } else {
                resolve("NA");
            }
        });
    });
}


// const addUnavailability = async (request, response) => {
//     const { user_id, date, boat_ids, type, from_time, to_time } = request.body;

//     try {
//         // ---------- Mandatory validation ----------
//         if (!user_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "user_id" });
//         if (!date) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "date" });
//         if (!boat_ids) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "boat_ids" });
//         if (!type) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "type" });

//         if (type == 1) {
//             if (!from_time) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "from_time" });
//             if (!to_time) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "to_time" });
//         }

//         // ---------- Check User ----------
//         const [CheckUser] = await new Promise((resolve, reject) => {
//             const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//             connection.query(query, [user_id], (error, result) => {
//                 if (error) reject(error);
//                 else resolve(result);
//             });
//         });

//         if (!CheckUser) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
//         }
//         if (CheckUser.active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
//         }

//         // ---------- Check booking conflicts ----------
//         const bookings = await new Promise((resolve, reject) => {
//             const query = `
//                 SELECT booking_time 
//                 FROM trip_booking_master 
//                 WHERE boat_id = ? AND date = ? AND delete_flag = 0
//             `;
//             connection.query(query, [boat_ids, date], (err, result) => {
//                 if (err) reject(err);
//                 else resolve(result);
//             });
//         });

//         if (bookings.length > 0 && type == 1) {
//             const reqStart = moment(`${date} ${from_time}`, "YYYY-MM-DD HH:mm:ss");
//             const reqEnd = moment(`${date} ${to_time}`, "YYYY-MM-DD HH:mm:ss");

//             for (const booking of bookings) {
//                 const bookingTime = moment(`${date} ${booking.booking_time}`, "YYYY-MM-DD HH:mm:ss");

//                 if (bookingTime.isBetween(reqStart, reqEnd, null, "[]")) {
//                     return response.status(200).json({
//                         success: false,
//                         msg: [`This boat has a booking at ${bookingTime.format('HH:mm')} on ${date}`],
//                         boat_ids,
//                         booking_time: bookingTime.format('YYYY-MM-DD HH:mm:ss')
//                     });
//                 }
//             }
//         }

//         if (bookings.length > 0 && type == 0) {
//             return response.status(200).json({
//                 success: false,
//                 msg: [`This boat already has a booking on ${date}, full day unavailability not allowed`, `This boat already has a booking on ${date}, full day unavailability not allowed`],
//                 boat_ids
//             });
//         }

//         // ---------- Insert unavailability ----------
//         await new Promise((resolve, reject) => {
//             const InsertQuery = `
//                 INSERT INTO unavailability_master(user_id, date, boat_id, type, from_time, to_time, createtime, updatetime) 
//                 VALUES(?, ?, ?, ?, ?, ?, now(), now())
//             `;
//             connection.query(InsertQuery, [user_id, date, boat_ids, type, from_time, to_time], (err, res) => {
//                 if (err) reject(err);
//                 else resolve(res);
//             });
//         });

//         return response.status(200).json({
//             success: true,
//             msg: languageMessage.BoatUnavailability,
//             boat_ids
//         });

//     } catch (error) {
//         console.error("Error in addUnavailability:", error);
//         return response.status(500).json({
//             success: false,
//             msg: languageMessage.internalServerError,
//             error: error.message
//         });
//     }
// };
const addUnavailability = async (request, response) => {
    const { user_id, date, boat_ids, type, from_time, to_time } = request.body;

    try {
        // ---------- Mandatory validation ----------
        if (!user_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "user_id" });
        if (!date) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "date" });
        if (!boat_ids) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "boat_ids" });
        if (!type) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "type" });

        if (type == 1) {
            if (!from_time) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "from_time" });
            if (!to_time) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "to_time" });
        }

        // ---------- Check User ----------
        const [CheckUser] = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (!CheckUser) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }
        if (CheckUser.active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }

        // ---------- Check if already unavailable ----------
        const unavailability = await new Promise((resolve, reject) => {
            const query = `
                SELECT type, from_time, to_time 
                FROM unavailability_master 
                WHERE boat_id = ? AND date = ? AND delete_flag = 0
            `;
            connection.query(query, [boat_ids, date], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });

        if (unavailability.length > 0) {
            const reqStart = moment(`${date} ${from_time || "00:00:00"}`, "YYYY-MM-DD hh:mm:ss");
            const reqEnd = moment(`${date} ${to_time || "23:59:59"}`, "YYYY-MM-DD hh:mm:ss");

            for (const u of unavailability) {
                if (u.type == 0) {
                    return response.status(200).json({
                        success: false,
                        msg: [`This boat is already marked unavailable for the full day on ${moment(date).format("DD-MM-YYYY")}`],
                        boat_ids
                    });
                } else {
                    const uStart = moment(`${date} ${u.from_time}`, "YYYY-MM-DD hh:mm:ss");
                    const uEnd = moment(`${date} ${u.to_time}`, "YYYY-MM-DD hh:mm:ss");

                    if (reqStart.isBefore(uEnd) && uStart.isBefore(reqEnd)) {
                        return response.status(200).json({
                            success: false,
                            msg: [`This boat is already unavailable from ${uStart.format("hh:mm A")} to ${uEnd.format("hh:mm A")} on ${moment(date).format("DD-MM-YYYY")}`],
                            boat_ids
                        });
                    }
                }
            }
        }

        // ---------- Check booking conflicts ----------
        const bookings = await new Promise((resolve, reject) => {
            const query = `
                SELECT booking_time 
                FROM trip_booking_master 
                WHERE boat_id = ? AND date = ? AND delete_flag = 0
            `;
            connection.query(query, [boat_ids, date], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });

        if (bookings.length > 0 && type == 1) {
            const reqStart = moment(`${date} ${from_time}`, "YYYY-MM-DD HH:mm:ss");
            const reqEnd = moment(`${date} ${to_time}`, "YYYY-MM-DD HH:mm:ss");

            for (const booking of bookings) {
                const bookingTime = moment(`${date} ${booking.booking_time}`, "YYYY-MM-DD hh:mm:ss");

                if (bookingTime.isBetween(reqStart, reqEnd, null, "[]")) {
                    return response.status(200).json({
                        success: false,
                        msg: [`This boat has a booking at ${bookingTime.format("hh:mm A")} on ${moment(date).format("DD-MM-YYYY")}`, `This boat has a booking at ${bookingTime.format("hh:mm A")} on ${moment(date).format("DD-MM-YYYY")}`],
                        boat_ids,
                        booking_time: bookingTime.format("YYYY-MM-DD HH:mm:ss")
                    });
                }
            }
        }

        if (bookings.length > 0 && type == 0) {
            return response.status(200).json({
                success: false,
                msg: [`This boat already has a booking on ${moment(date).format("DD-MM-YYYY")}, full day unavailability not allowed`, `This boat already has a booking on ${moment(date).format("DD-MM-YYYY")}, full day unavailability not allowed`],
                boat_ids
            });
        }

        // ---------- Insert unavailability ----------
        await new Promise((resolve, reject) => {
            const InsertQuery = `
                INSERT INTO unavailability_master(user_id, date, boat_id, type, from_time, to_time, createtime, updatetime) 
                VALUES(?, ?, ?, ?, ?, ?, now(), now())
            `;
            connection.query(InsertQuery, [user_id, date, boat_ids, type, from_time, to_time], (err, res) => {
                if (err) reject(err);
                else resolve(res);
            });
        });

        return response.status(200).json({
            success: true,
            msg: languageMessage.BoatUnavailability,
            boat_ids
        });

    } catch (error) {
        console.error("Error in addUnavailability:", error);
        return response.status(500).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message
        });
    }
};


const getUnavailabiltyDate = async (request, response) => {
    const { user_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        const CheckUser = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });
        if (CheckUser.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }
        if (CheckUser[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }
        var sqlSelectSql = "SELECT unavailability_id,date,user_id,boat_id,boat_type, from_time, to_time, type FROM unavailability_master WHERE user_id = ? AND delete_flag =0 GROUP BY date";
        connection.query(sqlSelectSql, [user_id], async (error, resultUnavailability) => {
            if (error) {
                return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
            }
            var unavailability_arr = [];



            if (resultUnavailability.length <= 0) {
                return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, unavailability_arr: "NA" });
            }
            if (resultUnavailability.length > 0) {
                for (var data of resultUnavailability) {
                    unavailability_arr.push({
                        unavailability_id: data.unavailability_id,
                        date: (data.date != "0000-00-00") ? moment(data.date).format("YYYY-MM-DD") : "NA",
                        boat_id: data.boat_id,
                        boat_type: data.boat_type,
                        specific_time: data.type == 0 ? "Full Day" : moment(data.from_time, "hh:mm:ss").format("hh:mm A") + " - " + moment(data.to_time, "hh:mm:ss").format("hh:mm A"),
                    })
                }
                return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, unavailability_arr: unavailability_arr.length > 0 ? unavailability_arr : 'NA' });
            }
        })
    } catch (error) {
        return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}

const getUnavailabilty = async (request, response) => {
    const { user_id, date } = request.query;

    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!date) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'date' });
        }

        const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?"
        connection.query(deleteChat, [user_id], async (deleteError, deleteResult) => {
            if (deleteError) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: deleteError.message })
            }

            // Step 1: Check if boat_type == 1 exists
            const checkBoatTypeQuery = `
            SELECT boat_type 
            FROM unavailability_master 
            WHERE user_id = ? AND date = ? AND delete_flag = 0 
            LIMIT 1
        `;
            const [boatTypeResult] = await new Promise((resolve, reject) => {
                connection.query(checkBoatTypeQuery, [user_id, date], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });

            let sqlSelectSql = `
            SELECT 
                um.unavailability_id,
                um.date,
                um.user_id,
                um.boat_id,
                um.boat_type,
                um.from_time, um.to_time, um.type,
                bm.boat_name_english 
            FROM unavailability_master AS um 
            JOIN boat_master AS bm ON bm.boat_id = um.boat_id 
            WHERE um.user_id = ? AND um.date = ? AND um.delete_flag = 0
        `;

            // Step 2: If boat_type is 1, add GROUP BY
            if (boatTypeResult && boatTypeResult.boat_type == 1) {
                sqlSelectSql += ` GROUP BY um.boat_type`;
            }

            connection.query(sqlSelectSql, [user_id, date], async (error, resultUnavailability) => {
                if (error) {
                    return response.status(500).json({
                        success: false,
                        msg: languageMessage.internalServerError,
                        error: error.message
                    });
                }

                let unavailability_arr = [];

                if (resultUnavailability.length === 0) {
                    return response.status(200).json({
                        success: true,
                        msg: languageMessage.msgDataFound,
                        unavailability_arr: "NA"
                    });
                }

                for (let data of resultUnavailability) {
                    unavailability_arr.push({
                        navailability_id: data.unavailability_id,
                        date: (data.date != "0000-00-00") ? moment(data.date).format("YYYY-MM-DD") : "NA",
                        boat_id: data.boat_id,
                        boat_type: data.boat_type,
                        boat_type_label: (data.boat_type == 1) ? "All Boat" : (data.boat_type == 0) ? data.boat_name_english : "NA",
                        specific_time: data.type == 0 ? "Full Day" : moment(data.from_time, "hh:mm:ss").format("hh:mm A") + " - " + moment(data.to_time, "hh:mm:ss").format("hh:mm A")
                    });
                }

                return response.status(200).json({
                    success: true,
                    msg: languageMessage.msgDataFound,
                    unavailability_arr: unavailability_arr.length > 0 ? unavailability_arr : 'NA'
                });
            });
        })

    } catch (error) {
        return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};



// const getAllRatings = async (request, response) => {
//     const { owner_id } = request.query;
//     try {
//         if (!owner_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_id' });
//         }
//         const userCheck = await new Promise((resolve, reject) => {
//             const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//             connection.query(query, [owner_id], (error, result) => {
//                 if (error) reject(error);
//                 else resolve(result);
//             });
//         });
//         if (userCheck.length === 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
//         }
//         if (userCheck[0].active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
//         }
//         //     const fetchTripIds = await new Promise((resolve, reject) => {
//         //         const query = "SELECT trip_id FROM trip_master WHERE user_id = ? AND delete_flag = 0";
//         //         connection.query(query, [owner_id], (error, result) => {
//         //             if (error) reject(error);
//         //             else resolve(result);
//         //         });
//         //     });
//         var total_rating = await getAllTripRating(owner_id);
//         const rating_arr = [];
//         //     if (fetchTripIds.length === 0) {
//         //         return response.status(200).json({success: true,msg: languageMessage.msgDataFound,rating_arr: "NA",total_rating : total_rating});
//         //     }

//         //     const rating_arr = await Promise.all(fetchTripIds.map((item) => {
//         //         return new Promise((resolve, reject) => {
//         const fetchRatings = `SELECT rrm.rating_review_id,um.image,um.l_name,rrm.review,rrm.total_rating,rrm.createtime FROM rating_review_master AS rrm JOIN user_master AS um ON um.user_id = rrm.user_id WHERE rrm.delete_flag = 0 AND um.delete_flag = 0 AND rrm.owner_id = ?;`;
//         connection.query(fetchRatings, [owner_id], (error, ratingData) => {
//             if (error) {
//                 return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//             }
//             if (ratingData.length === 0) {
//                 return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, rating_arr: rating_arr.length > 0 ? rating_arr : "NA", total_rating: 0 });
//             }
//             if (ratingData.length > 0) {
//                 for (var row of ratingData) {
//                     rating_arr.push({
//                         rating_review_id: row.rating_review_id,
//                         trip_id: row.trip_id,
//                         name: row.l_name || null,
//                         image: row.image || null,
//                         review: row.review || null,
//                         total_rating_average: row.total_rating,
//                         createtime: row.createtime ? moment(row.createtime).fromNow() : null
//                     })
//                 }
//                 return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, rating_arr: rating_arr.length > 0 ? rating_arr : "NA", total_rating: total_rating });
//             }
//         });
//     } catch (error) {
//         return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//     }
// };


const getAllRatings = async (request, response) => {
    const { owner_id } = request.query;
    try {
        if (!owner_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_id' });
        }

        // --- USER CHECK ---
        const userCheck = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, user_type, owner_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
            connection.query(query, [owner_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (userCheck.length === 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }
        if (userCheck[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }

        // --- FIND MAIN OWNER ---
        let mainOwnerId;
        if (userCheck[0].user_type == 3) {
            mainOwnerId = owner_id;
        } else {
            mainOwnerId = userCheck[0].owner_id;   // staff's owner
        }

        // --- GET ALL STAFF OF THIS OWNER ---
        const staffList = await new Promise((resolve, reject) => {
            const sql = "SELECT user_id FROM user_master WHERE owner_id = ? AND delete_flag = 0 AND user_type = 2";
            connection.query(sql, [mainOwnerId], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });

        // Build owner + all staff IDs
        let ownerStaffIds = [mainOwnerId];
        staffList.forEach(s => ownerStaffIds.push(s.user_id));

        // Total rating
        const total_rating = await getAllTripRating(mainOwnerId);

        const rating_arr = [];

        // --- UPDATED QUERY: RETURNS OWNER + STAFF RATINGS ---
        const fetchRatings = `
            SELECT rrm.rating_review_id, rrm.trip_id, um.image, um.l_name,
                   rrm.review, rrm.total_rating, rrm.createtime
            FROM rating_review_master rrm
            JOIN user_master um ON um.user_id = rrm.user_id
            WHERE rrm.delete_flag = 0
              AND um.delete_flag = 0
              AND rrm.owner_id IN (?)
        `;

        connection.query(fetchRatings, [ownerStaffIds], (error, ratingData) => {
            if (error) {
                return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
            }

            if (ratingData.length === 0) {
                return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, rating_arr: "NA", total_rating: 0 });
            }

            for (var row of ratingData) {
                rating_arr.push({
                    rating_review_id: row.rating_review_id,
                    trip_id: row.trip_id,
                    name: row.l_name || null,
                    image: row.image || null,
                    review: row.review || null,
                    total_rating_average: row.total_rating,
                    createtime: row.createtime ? moment(row.createtime).fromNow() : null
                });
            }

            return response.status(200).json({
                success: true,
                msg: languageMessage.msgDataFound,
                rating_arr,
                total_rating
            });
        });

    } catch (error) {
        return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};





async function getAllTripRating(owner_id) {
    return new Promise((resolve, reject) => {
        const fetchRatings = `SELECT AVG(rrm.total_rating) AS average_rating FROM rating_review_master AS rrm JOIN user_master AS um ON um.user_id = rrm.user_id WHERE rrm.delete_flag = 0 AND rrm.owner_id = ? `;
        connection.query(fetchRatings, [owner_id], (error, resultRating) => {
            if (error) {
                reject(error.message)
            }
            return resolve(resultRating.length > 0 ? (resultRating[0].average_rating != null) ? resultRating[0].average_rating : 0 : 0)
        })
    })
}
// view rating
const viewRating = async (request, response) => {
    const { rating_review_id } = request.query;
    try {
        if (!rating_review_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'rating_review_id' })
        }
        let result = await new Promise((resolve, reject) => {
            let fetchRatings = "SELECT rm.rating_review_id, rm.user_id, rm.trip_id, rm.review,rm.total_rating, rm.clean, rm.time, rm.hospitality, rm.captain, um.l_name,um.image, rm.createtime FROM rating_review_master rm JOIN user_master um ON rm.user_id = um.user_id WHERE rm.delete_flag = 0 AND rm.rating_review_id = ?";
            connection.query(fetchRatings, [rating_review_id], async (error, data) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(data)
                }
            })
        });
        if (result.length <= 0) {
            return response.status(200).json({ success: true, msg: languageMessage.msgDataNotFound, rating_arr: "NA" })
        }
        let rating_arr = {}
        let data = result[0];
        rating_arr = {
            rating_review_id: data.rating_review_id,
            name: data.l_name,
            image: data.image,
            total_rating: data.total_rating,
            clean: data.clean,
            time: data.time,
            hospitality: data.hospitality,
            captain: data.captain,
            review: data.review,
            addon_rating: await getAddonRating(data.rating_review_id),
            createtime: moment(data.createtime).fromNow(true) === "a minute"
                ? "1 min ago"
                : moment(data.createtime).fromNow(true) === "an hour"
                    ? "1 hour ago" : moment(data.createtime).fromNow(true) === "a month"
                        ? "1 month ago"
                        : moment(data.createtime).fromNow(true) + " ago",
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, rating_arr: rating_arr ? rating_arr : "NA", key: "6" })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}

async function getAddonRating(rating_review_id) {
    return new Promise((resolve, reject) => {
        const fetchRatings = `SELECT arm.addon_rating_id,am.addon_name, arm.rating_review_id, arm.addon_id, arm.rating FROM addon_rating_master as arm JOIN addon_master as am ON am.addon_id = arm.addon_id WHERE arm.delete_flag = 0 AND arm.rating_review_id = ?`;
        connection.query(fetchRatings, [rating_review_id], (error, resultRating) => {
            if (error) {
                reject(error.message)
            }
            var addon_arr = [];
            if (resultRating.length > 0) {
                for (var data of resultRating) {
                    addon_arr.push({
                        addon_rating_id: data.addon_rating_id,
                        rating_review_id: data.rating_review_id,
                        addon_id: data.addon_id,
                        rating: data.rating,
                        addon_name: data.addon_name,
                    });
                }
                return resolve(addon_arr.length > 0 ? addon_arr : "NA")
            } else {
                return resolve("NA")
            }
        })
    })
}
const getContent = async (request, response) => {
    let { language_id } = request.query;
    try {
        if (!language_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'language_id' });
        }
        const webPath = 'https://myboatonline.com/app/server/ownerAPI/'
        language_id = language_id || 0;
        const fetchPrivacyPolicy =
            "SELECT content_id, content_type, content, content_2, content_3, content_4,content_5, createtime FROM content_master WHERE delete_flag = 0";
        connection.query(fetchPrivacyPolicy, async (error, result) => {
            if (error) {
                return response.status(500).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: error.message,
                });
            }
            if (result.length == 0) {
                return response.status(404).json({
                    success: false,
                    msg: languageMessage.msgDataNotFound,
                });
            }
            const content_arr = result.map((data) => ({
                content_id: data.content_id,
                content_type: data.content_type,
                content_english: data.content,
                content_url: `${webPath}get_content_by_id?content_id=${data.content_id}&content_type=${data.content_type}&language_id=${language_id}`,
                createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A"),
            }));
            return response.status(200).json({
                success: true,
                msg: languageMessage.msgDataFound,
                content_arr: content_arr,
            });
        });
    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
        });
    }
};
// get content by Id
const getContentById = async (request, response) => {
    const { content_id, content_type, language_id } = request.query;
    try {
        if (!content_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'content_id' })
        }
        if (!content_type) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'content_type' })
        }
        let checkContent;
        if (language_id == 0) {
            checkContent = "SELECT content_id, content_type, content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
        }
        else if (language_id == 1) {
            console.log('vikas');
            checkContent = "SELECT content_id, content_type, content_2 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
        }
        else if (language_id == 2) {
            checkContent = "SELECT content_id, content_type, content_3 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
        }
        else if (language_id == 3) {
            checkContent = "SELECT content_id, content_type, content_4 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
        }
        else if (language_id == 4) {
            checkContent = "SELECT content_id, content_type, content_5 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
        } else {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        connection.query(checkContent, [content_type], async (err, res) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message })
            }
            if (res.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
            }
            if (res.length > 0) {
                let content_en = res[0].content;
                let new12 = '<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src * data: gap: content:"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, minimal-ui"><title>Data</title></head><body style="word-break: break-all;">' + content_en + '</body></html>';
                return response.status(200).send(new12)
            }
            else {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
            }
        })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}

// function for fetch upcoming trips
// async function upcomingTrip(userId) {
//     return new Promise((resolve, reject) => {
//         const sqlSelect = `SELECT tbm.trip_booking_id,tbm.booking_time,tbm.random_booking_id,tm.trip_id,tm.trip_image,tm.random_id,tm.boat_id,tbm.total_amount,tbm.date,bm.boat_name_english FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id WHERE tm.delete_flag = 0 AND tm.user_id = ? AND tbm.date > ? AND tbm.cancle_status = 0 order by tbm.trip_booking_id desc`;

//         connection.query(sqlSelect, [userId, kuwaitTime], (error, results) => {
//             if (error) {
//                 return reject(error.message);
//             }

//             if (results.length === 0) {
//                 return resolve("NA");
//             }

//             const tripArr = results.map(data => ({
//                 trip_booking_id: data.trip_booking_id,
//                 trip_id: data.trip_id,
//                 trip_image: data.trip_image,
//                 boat_name_english: data.boat_name_english,
//                 booking_date: moment(data.date).format('DD-MM-YYYY'),
//                 random_booking_id: data.random_booking_id,
//                 total_amount: data.total_amount ? Number(data.total_amount).toFixed(2) : '0.00',
//                 booking_time: data.booking_time,
//             }));

//             resolve(tripArr);
//         });
//     });
// }


async function upcomingTrip(userIdsCSV) {
    return new Promise((resolve, reject) => {

        const sqlSelect = `
            SELECT tbm.trip_booking_id, tbm.booking_time, tbm.random_booking_id,
                   tm.trip_id, tm.trip_image, tm.random_id, tm.boat_id,
                   tbm.total_amount, tbm.date, bm.boat_name_english
            FROM trip_master tm
            JOIN boat_master bm ON tm.boat_id = bm.boat_id
            JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id
            WHERE tm.delete_flag = 0 
              AND tm.user_id IN (${userIdsCSV})
              AND tbm.date > ?
              AND tbm.cancle_status = 0
            ORDER BY tbm.trip_booking_id DESC
        `;

        connection.query(sqlSelect, [kuwaitTime], (error, results) => {
            if (error) return reject(error.message);

            if (results.length === 0) return resolve("NA");

            const tripArr = results.map(data => ({
                trip_booking_id: data.trip_booking_id,
                trip_id: data.trip_id,
                trip_image: data.trip_image,
                boat_name_english: data.boat_name_english,
                booking_date: moment(data.date).format('DD-MM-YYYY'),
                random_booking_id: data.random_booking_id,
                total_amount: data.total_amount ? Number(data.total_amount).toFixed(2) : '0.00',
                booking_time: data.booking_time,
            }));

            resolve(tripArr);
        });
    });
}



async function historyTrip(userId) {
    return new Promise((resolve, reject) => {
        const sqlSelect = `SELECT tbm.trip_booking_id,tbm.booking_time,tbm.random_booking_id,tm.trip_id,tm.trip_image, tbm.cancle_status,tm.random_id,tm.boat_id,tbm.total_amount,tbm.date,bm.boat_name_english FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id WHERE tm.delete_flag = 0 AND tm.user_id = ? AND (tbm.date < ? OR tbm.cancle_status = 1) order by tbm.trip_booking_id desc`;

        connection.query(sqlSelect, [userId, kuwaitTime], (error, results) => {
            if (error) {
                return reject(error.message);
            }

            if (results.length === 0) {
                return resolve("NA");
            }

            const tripArr = results.map(data => ({
                trip_booking_id: data.trip_booking_id,
                trip_id: data.trip_id,
                trip_image: data.trip_image,
                boat_name_english: data.boat_name_english,
                booking_date: moment(data.date).format('DD-MM-YYYY'),
                random_booking_id: data.random_booking_id,
                total_amount: data.total_amount ? Number(data.total_amount).toFixed(2) : '0.00',
                cancle_status: data.cancle_status,
                booking_time: data.booking_time,
            }));

            resolve(tripArr);
        });
    });
}


// async function ongoingTrip(userId) {
//     return new Promise((resolve, reject) => {
//         const sqlSelect = `SELECT tbm.trip_booking_id, tbm.booking_time,tbm.random_booking_id,tm.trip_id,tm.trip_image,tm.random_id,tm.boat_id,tbm.total_amount,tbm.date,bm.boat_name_english
//             FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id WHERE tm.delete_flag = 0 AND tm.user_id = ? AND tbm.date = ? AND cancle_status = 0 order by tbm.trip_booking_id desc`;

//         connection.query(sqlSelect, [userId, kuwaitTime], (error, results) => {
//             if (error) {
//                 return reject(error.message);
//             }

//             if (results.length === 0) {
//                 return resolve("NA");
//             }

//             const tripArr = results.map(data => ({
//                 trip_booking_id: data.trip_booking_id,
//                 trip_id: data.trip_id,
//                 trip_image: data.trip_image,
//                 boat_name_english: data.boat_name_english,
//                 booking_date: moment(data.date).format('DD-MM-YYYY'),
//                 random_booking_id: data.random_booking_id,
//                 total_amount: data.total_amount ? Number(data.total_amount).toFixed(2) : '0.00',
//                 booking_time: data.booking_time,
//             }));

//             resolve(tripArr);
//         });
//     });
// }

async function ongoingTrip(userIdsCSV) {
    return new Promise((resolve, reject) => {

        const sqlSelect = `
            SELECT tbm.trip_booking_id, tbm.booking_time, tbm.random_booking_id,
                   tm.trip_id, tm.trip_image, tm.random_id, tm.boat_id,
                   tbm.total_amount, tbm.date, bm.boat_name_english
            FROM trip_master tm
            JOIN boat_master bm ON tm.boat_id = bm.boat_id
            JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id
            WHERE tm.delete_flag = 0 
              AND tm.user_id IN (${userIdsCSV})
              AND tbm.date = ?
              AND tbm.cancle_status = 0
            ORDER BY tbm.trip_booking_id DESC
        `;

        connection.query(sqlSelect, [kuwaitTime], (error, results) => {
            if (error) return reject(error.message);

            if (results.length === 0) return resolve("NA");

            const tripArr = results.map(data => ({
                trip_booking_id: data.trip_booking_id,
                trip_id: data.trip_id,
                trip_image: data.trip_image,
                boat_name_english: data.boat_name_english,
                booking_date: moment(data.date).format('DD-MM-YYYY'),
                random_booking_id: data.random_booking_id,
                total_amount: data.total_amount ? Number(data.total_amount).toFixed(2) : '0.00',
                booking_time: data.booking_time,
            }));

            resolve(tripArr);
        });
    });
}


// get wallet details
const getWalletDetails = async (request, response) => {
    const { user_id } = request.query;
    try {
        const CheckUser = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, active_flag, user_type FROM user_master WHERE user_id = ? AND delete_flag = 0";
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });
        if (CheckUser.length === 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }
        if (CheckUser[0].active_flag === 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }
        let Ids = { owner_id: user_id, user_ids: [] };
        if (CheckUser[0].user_type === 2) {
            Ids = await fetchOwner(user_id);
        } else if (CheckUser[0].user_type === 3) {
            Ids = await fetchstaffIds(user_id);
        }
        const fetchTripId = `SELECT tm.trip_id, tm.random_id, tm.trip_name_english, tm.boat_id, tm.price_per_hour, tm.trip_date, tm.dates, 
                             bm.boat_name_english, dm.destination_english 
                             FROM trip_master tm 
                             JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                             JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                             WHERE (tm.user_id = ? OR tm.user_id IN (${Ids.user_ids}))`;
        connection.query(fetchTripId, [Ids.owner_id], async (error, result) => {
            if (error) {
                return response.status(500).json({ success: false, msg: languageMessage.internalServerError });
            }
            if (result.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, wallet_arr: [] });
            }
            try {
                let grandTotalAmount = 0;
                const result1 = await Promise.all(result.map(data => {
                    return new Promise((resolve, reject) => {
                        const fetchTripBookingData = `SELECT tbm.user_id, tbm.trip_id, tbm.date, tbm.hours, tbm.booking_time, tbm.total_amount, 
                                                      tbm.transaction_id, tbm.random_booking_id, um.name, um.image 
                                                      FROM trip_booking_master tbm 
                                                      JOIN user_master um ON tbm.user_id = um.user_id 
                                                      WHERE tbm.trip_id = ?`;
                        connection.query(fetchTripBookingData, [data.trip_id], (err, res) => {
                            if (err) {
                                reject(err);
                            } else {
                                const wallet_arr = res.map(booking => {
                                    grandTotalAmount += booking.total_amount;
                                    let Date = moment(booking.date).format("DD-MM-YYYY");
                                    const status = getCompleteStatus(Date, booking.hours, booking.booking_time)
                                    return {
                                        trip_id: data.trip_id,
                                        trip_name_english: data.trip_name_english,
                                        boat_name_english: data.boat_name_english,
                                        destination_english: data.destination_english,
                                        user_name: booking.name,
                                        user_image: booking.image,
                                        booking_date: moment(booking.date).format("DD-MM-YYYY"),
                                        booking_hours: booking.hours,
                                        booking_time: moment(booking.booking_time, 'HH:mm:ss A').format('HH:mm:ss A'),
                                        total_amount: booking.total_amount,
                                        transaction_id: booking.transaction_id,
                                        status: status,
                                        status_label: '0 = upcoming, 1= ongoing, 2 = completed',
                                    };
                                });
                                resolve(wallet_arr);
                            }
                        });
                    });
                }));
                const resultdata = result1.flat();
                return response.status(200).json({
                    success: true, msg: languageMessage.msgDataFound,
                    grandTotalAmount: Number(grandTotalAmount).toFixed(3),
                    wallet_arr: resultdata
                });
            } catch (err) {
                return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
        });
    } catch (error) {
        return response.status(500).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};
// function that return trip is upcoming , ongoing or completed.
function getCompleteStatus(date, hours, booking_time) {
    let currentDate = moment().format("DD-MM-YYYY");
    let bookingDateTime = moment(`${date} ${booking_time}`, "DD-MM-YYYY HH:mm:ss");
    if (moment(currentDate, "DD-MM-YYYY").isBefore(bookingDateTime, "day")) {
        return 0;
    }
    let startTime = bookingDateTime;
    let endTime = bookingDateTime.clone().add(hours, "hours");
    let currentTime = moment();
    if (currentTime.isBefore(startTime)) {
        return 0;
    } else if (currentTime.isSameOrAfter(startTime) && currentTime.isBefore(endTime)) {
        return 1;
    } else {
        return 2;
    }
}

const getAddons = async (request, response) => {
    try {
        const sql = `SELECT ascm.addon_subcategory_id, ascm.addon_id, ascm.sub_category_name, ascm.sub_category_name_arabic, ascm.image, ascm.createtime, am.addon_name ,am.addon_name_arabic FROM addon_subcategory_master ascm JOIN addon_master am ON ascm.addon_id = am.addon_id WHERE ascm.delete_flag = 0 ORDER BY ascm.createtime DESC`;

        connection.query(sql, async (error, result) => {
            if (error) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
            }

            if (result.length <= 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, addonCategoryArray: [] });
            }
            const addonMap = new Map();
            result.forEach(data => {
                const addonId = data.addon_id;
                if (!addonMap.has(addonId)) {
                    addonMap.set(addonId, {
                        addon_id: addonId,
                        addon_name: [data.addon_name, data.addon_name_arabic],
                        subcategories: []
                    });
                }
                addonMap.get(addonId).subcategories.push({
                    addon_subcategory_id: data.addon_subcategory_id,
                    sub_category_name: [data.sub_category_name, data.sub_category_name_arabic],
                    //   sub_category_name_arabic: data.sub_category_name_arabic,
                    image: data.image,
                    createtime: moment(data.createtime).format("DD-MMM-YYYY")
                });
            });

            const addonCategoryArray = Array.from(addonMap.values());

            return response.status(200).json({
                success: true,
                msg: languageMessage.msgDataFound,
                addonCategoryArray: addonCategoryArray
            });
        });

    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}

const getDestinaton = async (request, response) => {
    const { user_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
        }
        let checkUser = "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
        connection.query(checkUser, [user_id], async (error, result) => {
            if (error) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
            }
            if (result.length <= 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
            }
            if (result[0].active_flag == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
            }
            let destination_arr = [];
            let sqlSlectDestination = "SELECT destination_id, destination_image, destination_english, destination_arabic FROM destination_master WHERE delete_flag = 0";
            connection.query(sqlSlectDestination, async (error, resultDestination) => {
                if (error) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
                }
                if (resultDestination.length <= 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.msgDataFound, destination_arr: "NA" })
                }
                if (resultDestination.length > 0) {
                    for (var data of resultDestination) {
                        destination_arr.push({
                            destination_id: data.destination_id,
                            destination_image: data.destination_image,
                            destination: [data.destination_english, data.destination_arabic]
                        });
                    }
                    return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, destination_arr: destination_arr.length > 0 ? destination_arr : "NA" })
                }
            });
        });
    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}


// const getTripDetails = async (request, response) => {
//   const { trip_id } = request.query;
//   try {
//     if (!trip_id) {
//       return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'trip_id' })
//     }
//     let CheckTrip = await new Promise((resolve, reject) => {
//       let check = "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
//       connection.query(check, [trip_id], async (error, result) => {
//         if (error) {
//           reject(error)
//         }
//         else {
//           resolve(result)
//         }
//       })
//     });

//     if (CheckTrip.length == 0) {
//       return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
//     }

//     let ViewTrip = await new Promise((resolve, reject) => {
//       let tripQuery = `SELECT tm.trip_type_id, tm.trip_id, tm.country_id, tm.city_id, tm.user_id, tm.trip_name_english, tm.trip_image, tm.advertisement_type, tm.captain_name_english, tm.captain_name_arabic, tm.contact_number, tm.description_arabic, tm.gender, tm.country_id, tm.trip_type_id, tm.boat_id, tm.city_id, tm.pickup_point, tm.max_people, tm.description_english, tm.coupon_discount, tm.discount, tm.trip_time, tm.from_time, tm.to_time, tm.price_per_hour, tm.minimum_hours, tm.idle_hours, tm.trip_date, tm.dates, tm.destination_id, tm.free_to_cancel,tm.createtime, cm.country_name, ci.city_name, ttm.name_english AS trip_type_name, bm.boat_name_english,bm.boat_name_arabic FROM trip_master tm JOIN country_master cm ON tm.country_id = cm.country_id JOIN city_master ci ON tm.city_id = ci.city_id JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
//       connection.query(tripQuery, [trip_id], async (error, result) => {
//         if (error) {
//           reject(error)
//         }
//         else {
//           resolve(result)
//         }
//       })
//     });
//     if (ViewTrip.length == 0) {
//       return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_arr: [] })
//     }
//     let tripAddons = await new Promise((resolve, reject) => {
//       let addonQuery = `SELECT tam.trip_addon_id, tam.addon_id, tam.addon_subcategory_id, tam.trip_id, tam.price, tam.createtime,am.addon_name,
//         asm.sub_category_name FROM trip_addon_master tam LEFT JOIN addon_master am ON tam.addon_id = am.addon_id LEFT JOIN addon_subcategory_master asm ON tam.addon_subcategory_id = asm.addon_subcategory_id WHERE tam.trip_id = ? AND tam.delete_flag = 0`;
//       connection.query(addonQuery, [trip_id], async (error, result) => {
//         if (error) {
//           reject(error)
//         }
//         else {
//           resolve(result)
//         }
//       })
//     });

//     let tripImages = await new Promise((resolve, reject) => {
//       let imageQuery = "SELECT trip_image_id , image FROM trip_image_master WHERE trip_id = ? AND delete_flag = 0";
//       connection.query(imageQuery, [trip_id], async (error, result) => {
//         if (error) {
//           reject(error)
//         }
//         else {
//           resolve(result)
//         }
//       })
//     });
//     let trip_arr = [];
//     let data = ViewTrip[0];
//     trip_arr.push({
//       user_id: data.user_id,
//       trip_id: data.trip_id,
//       trip_image: data.trip_image,
//       advertisement_type: (data.advertisement_type == 0) ?  "Private" : (data.advertisement_type == 1) ?  "Public" :  "NA",
//       captain_name_english : [data.captain_name_english,data.captain_name_arabic],
//       contact_number: data.contact_number,
//       pickup_point: data.pickup_point,
//       max_people: data.max_people,
//       price_per_hour: data.price_per_hour,
//       minimum_hours: data.minimum_hours,
//       discount: data.discount,
//       coupon_discount: data.coupon_discount,
//       trip_time: (data.trip_time == 0) ? data.from_time + " - " + data.to_time : (data.trip_time == 1) ?  data.fixed_time : "NA",
//       idle_hours: data.idle_hours,
//       trip_date: (data.trip_date == 0) ? "All Days" : (data.trip_date == 1) ?  data.dates : (data.trip_date == 2) ? "Weekend(Friday-Saturday)" : "NA" ,
//       destinaton : await getDestinatonData(data.destination_id),
//       activity : await getTripActivity(data.trip_type_id),
//       activity_ids : data.trip_type_id,
//       tripImages: tripImages ? tripImages : 'NA',
//       createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
//       description_english : [data.description_english, data.description_arabic],
//       cancle_day: data.free_to_cancel,
//       country_name: data.country_name,
//       city_name: data.city_name,
//       boat_name_english: [data.boat_name_english,data.boat_name_arabic],
//       addons: tripAddons.map(addon => ({
//         trip_addon_id: addon.trip_addon_id,
//         addon_id: addon.addon_id,
//         addon_subcategory_id: addon.addon_subcategory_id,
//         trip_id: addon.trip_id,
//         price: addon.price,
//         createtime: moment(addon.createtime).format("DD-MM-YYYY hh:ss A"),
//         addon_name: addon.addon_name,
//         sub_category_name: addon.sub_category_name
//       }))
//     });

//     return response.status(200).json({success: true,msg: languageMessage.msgDataFound,trip_arr: trip_arr});
//   }
//   catch (error) {
//     return response.status(200).json({success: false,msg: languageMessage.internalServerError,error: error.message})
//   }
// }


const getTripDetails = async (request, response) => {
    const { trip_id } = request.query;
    try {
        if (!trip_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'trip_id' });
        }

        let CheckTrip = await new Promise((resolve, reject) => {
            let check = "SELECT trip_id, user_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
            connection.query(check, [trip_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckTrip.length === 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }

        let getCoupon = await new Promise((resolve, reject) => {
            let getSql = "SELECT coupon_code, start_date, end_date, coupon_id FROM coupon_master WHERE trip_id = ? AND delete_flag = 0"
            connection.query(getSql, [trip_id], (err, res) => {
                if (err) reject(err);
                else resolve(res);
            })
        });

        let newUserId = CheckTrip[0].user_id;

        // WRAP THIS IN A PROMISE TOO
        await new Promise((resolve, reject) => {
            const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?";
            connection.query(deleteChat, [newUserId], (deleteError, deleteResult) => {
                if (deleteError) reject(deleteError);
                else resolve(deleteResult);
            });
        });

        // NOW CONTINUE WITH THE REST
        let ViewTrip = await new Promise((resolve, reject) => {
            let tripQuery = `SELECT tm.trip_type_id, tm.trip_id, tm.country_id, tm.city_id, tm.user_id, tm.trip_name_english, tm.trip_image, 
                tm.advertisement_type, tm.captain_name_english, tm.captain_name_arabic, tm.contact_number, tm.description_arabic, tm.gender, 
                tm.boat_id, tm.pickup_point, tm.max_people, tm.description_english, tm.coupon_discount, tm.discount, tm.trip_time, 
                tm.from_time, tm.to_time, tm.fixed_time, tm.price_per_hour, tm.minimum_hours, tm.idle_hours, tm.trip_date, tm.dates, 
                tm.destination_id, tm.free_to_cancel, tm.createtime, cm.country_name, ci.city_name, ttm.name_english AS trip_type_name, tm.advertisement_type,
                bm.boat_name_english, bm.boat_name_arabic 
                FROM trip_master tm 
                JOIN country_master cm ON tm.country_id = cm.country_id 
                JOIN city_master ci ON tm.city_id = ci.city_id 
                JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id 
                WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
            connection.query(tripQuery, [trip_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (ViewTrip.length === 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_arr: [] });
        }

        let tripImages = await new Promise((resolve, reject) => {
            let imageQuery = "SELECT trip_image_id , image FROM trip_image_master WHERE trip_id = ? AND delete_flag = 0";
            connection.query(imageQuery, [trip_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        let tripAddons = await new Promise((resolve, reject) => {
            let addonQuery = `SELECT tam.trip_addon_id, tam.addon_id, tam.addon_subcategory_id, tam.trip_id, tam.price, tam.createtime,
                am.addon_name, asm.sub_category_name 
                FROM trip_addon_master tam 
                LEFT JOIN addon_master am ON tam.addon_id = am.addon_id 
                LEFT JOIN addon_subcategory_master asm ON tam.addon_subcategory_id = asm.addon_subcategory_id 
                WHERE tam.trip_id = ? AND tam.delete_flag = 0`;
            connection.query(addonQuery, [trip_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        const data = ViewTrip[0];
        const groupedAddons = [];
        let totalAddonPrice1 = 0;

        tripAddons.forEach(addon => {
            const addonName = addon.addon_name || "Others";
            const subCat = addon.sub_category_name || "NA";
            const price = Number(addon.price) || 0;
            totalAddonPrice1 += price;
            const existing = groupedAddons.find(item => item.addonName === addonName);
            if (existing) {
                existing.subCat += `, ${subCat}`;
            } else {
                groupedAddons.push({ addonName: addonName, subCat: subCat, price: price });
            }
        });

        let trip_arr = {
            user_id: data.user_id,
            trip_id: data.trip_id,
            trip_image: data.trip_image,
            advertisement_type: data.advertisement_type,
            advertisement_type_label: data.advertisement_type === 0 ? "Private" : data.advertisement_type === 1 ? "Public" : "NA",
            captain_name_english: [data.captain_name_english, data.captain_name_english],
            contact_number: data.contact_number,
            pickup_point: data.pickup_point,
            max_people: data.max_people,
            price_per_hour: data.price_per_hour,
            minimum_hours: data.minimum_hours,
            discount: data.discount,
            coupon_discount: data.coupon_discount,
            coupon_code: getCoupon.length > 0 ? getCoupon[0].coupon_code : "NA",
            coupon_start_date: getCoupon.length > 0 ? moment(getCoupon[0].start_date).format("DD-MM-YYYY") : "NA",
            coupon_end_date: getCoupon.length > 0 ? moment(getCoupon[0].end_date).format("DD-MM-YYYY") : "NA",
            trip_time: data.trip_time === 0 ? moment(data.from_time, "HH:mm:ss").format("hh:mm A") + " - " + moment(data.to_time, "HH:mm:ss").format("hh:mm A") : data.trip_time == 1 ? moment(data.from_time, "HH:mm:ss").format("hh:mm A") : "NA",
            idle_hours: data.idle_hours,
            trip_date: data.trip_date === 0 ? "All Days" : data.trip_date === 1 ? data.dates : data.trip_date === 2 ? "Weekend(Friday-Saturday)" : "NA",
            trip_date_type: data.trip_date,
            destinaton: await getDestinatonData(data.destination_id),
            activity: await getTripActivity(data.trip_type_id),
            activity_ids: data.trip_type_id,
            boat_id: data.boat_id,
            destination_id: data.destination_id,
            tripImages: tripImages.length > 0 ? tripImages : "NA",
            createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A"),
            description_english: [data.description_english, data.description_arabic],
            cancle_day: data.free_to_cancel,
            country_name: data.country_name,
            city_name: data.city_name,
            boat_name_english: [data.boat_name_english, data.boat_name_arabic],
            totalAddonPrice: totalAddonPrice1,
            addons: groupedAddons.length > 0 ? groupedAddons : "NA"
        };

        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, trip_arr: trip_arr });

    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};


// const getTripDetails = async (request, response) => {
//     const { trip_id } = request.query;
//     try {
//         if (!trip_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'trip_id' });
//         }

//         let CheckTrip = await new Promise((resolve, reject) => {
//             let check = "SELECT trip_id, user_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
//             connection.query(check, [trip_id], (error, result) => {
//                 if (error) reject(error);
//                 else resolve(result);
//             });
//         });

//         if (CheckTrip.length === 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
//         }

//         let getCoupon = await new Promise((resolve, reject) => {
//             let getSql = "SELECT coupon_code, start_date, end_date, coupon_id FROM coupon_master WHERE trip_id = ? AND delete_flag = 0"
//             connection.query(getSql, [trip_id], (err, res) => {
//                 if (err) {
//                     reject(err)
//                 } else {
//                     resolve(res)
//                 }
//             })
//         })


//         let newUserId = CheckTrip[0].user_id
//         const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?"
//         connection.query(deleteChat, [newUserId], async (deleteError, deleteResult) => {
//             if (deleteError) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: deleteError.message })
//             }

//             let ViewTrip = await new Promise((resolve, reject) => {
//                 let tripQuery = `SELECT tm.trip_type_id, tm.trip_id, tm.trip_type, tm.country_id, tm.city_id, tm.user_id, tm.trip_name_english, tm.trip_image, 
//         tm.advertisement_type, tm.captain_name_english, tm.captain_name_arabic, tm.contact_number, tm.description_arabic, tm.gender, 
//         tm.boat_id, tm.pickup_point, tm.max_people, tm.description_english, tm.coupon_discount, tm.discount, tm.trip_time, 
//         tm.from_time, tm.to_time, tm.fixed_time, tm.price_per_hour, tm.minimum_hours, tm.idle_hours, tm.trip_date, tm.dates, 
//         tm.destination_id, tm.free_to_cancel, tm.createtime, cm.country_name, ci.city_name, ttm.name_english AS trip_type_name,  tm.advertisement_type,
//         bm.boat_name_english, bm.boat_name_arabic 
//         FROM trip_master tm 
//         JOIN country_master cm ON tm.country_id = cm.country_id 
//         JOIN city_master ci ON tm.city_id = ci.city_id 
//         JOIN boat_master bm ON tm.boat_id = bm.boat_id 
//         JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id 
//         WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
//                 connection.query(tripQuery, [trip_id], (error, result) => {
//                     if (error) reject(error);
//                     else resolve(result);
//                 });
//             });

//             if (ViewTrip.length === 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_arr: [] });
//             }

//             let tripImages = await new Promise((resolve, reject) => {
//                 let imageQuery = "SELECT trip_image_id , image FROM trip_image_master WHERE trip_id = ? AND delete_flag = 0";
//                 connection.query(imageQuery, [trip_id], (error, result) => {
//                     if (error) reject(error);
//                     else resolve(result);
//                 });
//             });

//             let tripAddons = await new Promise((resolve, reject) => {
//                 let addonQuery = `SELECT tam.trip_addon_id, tam.addon_id, tam.addon_subcategory_id, tam.trip_id, tam.price, tam.createtime,
//         am.addon_name, asm.sub_category_name 
//         FROM trip_addon_master tam 
//         LEFT JOIN addon_master am ON tam.addon_id = am.addon_id 
//         LEFT JOIN addon_subcategory_master asm ON tam.addon_subcategory_id = asm.addon_subcategory_id 
//         WHERE tam.trip_id = ? AND tam.delete_flag = 0`;
//                 connection.query(addonQuery, [trip_id], (error, result) => {
//                     if (error) reject(error);
//                     else resolve(result);
//                 });
//             });



//             const data = ViewTrip[0];
//             const groupedAddons = [];
//             let totalAddonPrice1 = 0;

//             tripAddons.forEach(addon => {
//                 const addonName = addon.addon_name || "Others";
//                 const subCat = addon.sub_category_name || "NA";
//                 const price = Number(addon.price) || 0;
//                 totalAddonPrice1 += price;
//                 // Check if addonName already exists
//                 const existing = groupedAddons.find(item => item.addonName === addonName);
//                 if (existing) {
//                     existing.subCat += `, ${subCat}`;
//                 } else {
//                     groupedAddons.push({ addonName: addonName, subCat: subCat, price: price });
//                 }
//             });
//             let trip_arr = {
//                 user_id: data.user_id,
//                 trip_id: data.trip_id,
//                 trip_image: data.trip_image,
//                 // advertisement_type: data.advertisement_type,
//                 advertisement_type_label: data.advertisement_type === 0 ? "Private" : data.advertisement_type === 1 ? "Public" : "NA",
//                 captain_name_english: [data.captain_name_english, data.captain_name_english],
//                 contact_number: data.contact_number,
//                 pickup_point: data.pickup_point,
//                 max_people: data.max_people,
//                 price_per_hour: data.price_per_hour,
//                 minimum_hours: data.minimum_hours,
//                 discount: data.discount,
//                 coupon_discount: data.coupon_discount,
//                 coupon_code: getCoupon.length > 0 ? getCoupon[0].coupon_code : "NA",
//                 coupon_start_date: getCoupon.length > 0 ? moment(getCoupon[0].start_date).format("DD-MM-YYYY") : "NA",
//                 coupon_end_date: getCoupon.length > 0 ? moment(getCoupon[0].end_date).format("DD-MM-YYYY") : "NA",

//                 trip_time: data.trip_time === 0 ? moment(data.from_time, "HH:mm:ss").format("hh:mm A") + " - " + moment(data.to_time, "HH:mm:ss").format("hh:mm A") : data.trip_time == 1 ? moment(data.from_time, "HH:mm:ss").format("hh:mm A") : "NA",
//                 idle_hours: data.idle_hours,
//                 trip_date: data.trip_date === 0 ? "All Days" : data.trip_date === 1 ? data.dates : data.trip_date === 2 ? "Weekend(Friday-Saturday)" : "NA",
//                 trip_date_type: data.trip_date,
//                 destinaton: await getDestinatonData(data.destination_id),
//                 activity: await getTripActivity(data.trip_type_id),
//                 activity_ids: data.trip_type_id,
//                 boat_id: data.boat_id,
//                 destination_id: data.destination_id,
//                 tripImages: tripImages.length > 0 ? tripImages : "NA",
//                 createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A"),
//                 description_english: [data.description_english, data.description_arabic],
//                 cancle_day: data.free_to_cancel,
//                 country_name: data.country_name,
//                 city_name: data.city_name,
//                 boat_name_english: [data.boat_name_english, data.boat_name_arabic],
//                 totalAddonPrice: totalAddonPrice1,
//                 trip_type: data.trip_type,
//                 addons: groupedAddons.length > 0 ? groupedAddons : "NA"
//             };

//             return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, trip_arr: trip_arr ? trip_arr : "NA" });
//         })
//     } catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//     }
// };


const getBookedSlots = async (trip_id) => {
    return new Promise((resolve, reject) => {
        const slotSql = `
      SELECT 
        tbsm.slot_id, 
        tbsm.trip_id, 
        sm.start_time, 
        sm.end_time, 
        sm.date
      FROM trip_booking_slots_master tbsm
      JOIN slot_master sm 
        ON tbsm.slot_id = sm.slot_id
      WHERE 
        tbsm.trip_id = ? 
        AND tbsm.delete_flag = 0 
    `;

        connection.query(slotSql, [trip_id], (err, slotRes) => {
            if (err) {
                console.error("Error in getBookedSlots:", err);
                return reject(err);
            }

            const formattedSlots = (slotRes || []).map((slot) => ({
                slot_id: slot.slot_id,
                trip_id: slot.trip_id,
                start_time: moment(slot.start_time, "HH:mm:ss").format("hh:mm A"),
                end_time: moment(slot.end_time, "HH:mm:ss").format("hh:mm A"),
                date: slot.date
                    ? moment(slot.date).format("DD-MM-YYYY")
                    : "NA",
            }));

            resolve(formattedSlots);
        });
    });
};

const getBookedSlotsById = async (trip_booking_id) => {
    return new Promise((resolve, reject) => {
        //     const sql = `
        //   SELECT 
        //     tbs.slot_id, 
        //     sm.start_time, 
        //     sm.end_time 
        //   FROM trip_booking_slots_master tbs
        //   JOIN slot_master sm ON sm.slot_id = tbs.slot_id
        //   WHERE tbs.trip_booking_id = ? AND tbs.delete_flag = 0
        //   ORDER BY sm.start_time ASC
        // `;

        const slotSql = `
      SELECT 
        tbsm.slot_id, 
        tbsm.trip_id, 
        sm.start_time, 
        sm.end_time, 
        sm.date
      FROM trip_booking_slots_master tbsm
      JOIN slot_master sm 
        ON tbsm.slot_id = sm.slot_id
      WHERE 
        tbsm.trip_booking_id = ? 
        AND tbsm.delete_flag = 0
        ORDER BY sm.start_time ASC
    `;

        connection.query(slotSql, [trip_booking_id], (err, result) => {
            if (err) return reject(err);
            resolve(result);
        });
    });
};


const viewBookingDetails = async (request, response) => {
    const { user_id, trip_booking_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!trip_booking_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'trip_booking_id' });
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 2 OR user_type = 3)";
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
        }
        if (CheckUser[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }
        const CheckTrip = await new Promise((resolve, reject) => {
            const check = "SELECT trip_booking_id, ticket_count, trip_id FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0";
            connection.query(check, [trip_booking_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });


        if (CheckTrip.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
        }

        let ticket_count = CheckTrip[0].ticket_count || 0;

        let getSlots = await getBookedSlotsById(trip_booking_id)

        //check add to calendar 
        const checkCalendar = await new Promise((resolve, reject) => {
            let Sql = "SELECT user_id FROM calender_master WHERE delete_flag = 0 AND trip_booking_id = ? AND user_id = ?"
            connection.query(Sql, [trip_booking_id, user_id], (err, result) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(result)
                }
            })
        })
        let add_status = 0

        if (checkCalendar.length > 0) {
            add_status = 1
        }

        const ViewTrip = await new Promise((resolve, reject) => {
            const tripQuery = `
                SELECT tbm.total_amount, tbm.trip_status,tbm.captain_fee, tbm.user_id AS customer_id, tbm.cancle_status, tbm.addon_total_amount, tm.price_per_hour, tbm.coupon_code, tm.advertisement_type, tbm.hours_price,tbm.random_booking_id, tbm.hours,tbm.date,tbm.booking_time,
                       um.name,um.owner_company_name, um.f_name,um.l_name,um.image,um.address,
                       tm.trip_id, tm.user_id, tbm.discount, tbm.coupon_discount, tm.longitude,tm.latitude, tm.trip_image, tm.captain_name_english,
                       tm.boat_id, tm.pickup_point, tm.destination_id, ttm.name_english AS trip_type_name,
                       bm.boat_registration_number,bm.boat_year,bm.boat_size,bm.boat_capacity,bm.cabins,bm.toilet, 
                       bm.boat_name_english,bm.boat_brand,
                       dm.destination_english,dm.destination_arabic 
                FROM trip_master tm 
                JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id 
                LEFT JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                JOIN user_master um ON um.user_id = tm.user_id 
                JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id 
                WHERE tm.delete_flag = 0 AND tbm.trip_booking_id = ?;
            `;
            connection.query(tripQuery, [trip_booking_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (ViewTrip.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, trip_arr: [] });
        }

        // GROUPED ADDONS
        const groupedAddons = [];

        const tripAddons = await new Promise((resolve, reject) => {
            const addonQuery = `
                SELECT tam.trip_booking_item_id, am.image as addon_image, tam.addon_id, tam.sub_addon_id, tam.trip_id,
                       tam.quantity, tam.price_per_quantity as price_per_quantity,
                       am.addon_name, am.addon_name_arabic,
                       asm.sub_category_name, asm.sub_category_name_arabic, asm.image 
                FROM trip_booking_item_master tam 
                LEFT JOIN addon_master am ON tam.addon_id = am.addon_id 
                LEFT JOIN addon_subcategory_master asm ON tam.sub_addon_id = asm.addon_subcategory_id 
                WHERE tam.trip_booking_id = ? AND tam.delete_flag = 0
            `;
            connection.query(addonQuery, [trip_booking_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        tripAddons.forEach(addon => {
            const ratingsName = [addon.addon_name, addon.addon_name_arabic] || "Others";
            const addonName = addon.addon_name;

            const subAddon = {
                addon_subcategory_id: addon.sub_addon_id,
                subAddon_name: [addon.sub_category_name, addon.sub_category_name_arabic] || "NA",
                price: addon.price_per_quantity ? (addon.price_per_quantity).toFixed(2) : '0.00',
                quantity: addon.quantity,
                total_price: addon.price_per_quantity ? ((addon.price_per_quantity) * (addon.quantity)).toFixed(2) : '0.00',
                image: addon.image || null
            };

            const existingAddon = groupedAddons.find(item => item.addon_name1 === addonName);
            if (existingAddon) {
                existingAddon.subAddons.push(subAddon);
            } else {
                groupedAddons.push({
                    trip_booking_item_id: addon.trip_booking_item_id,
                    addon_id: addon.addon_id,
                    addon_name: ratingsName,
                    addon_name1: addon.addon_name,
                    addon_image: addon.addon_image,
                    subAddons: [subAddon]
                });
            }
        });

        // ADDONS FOR BILL
        let tripbillAddons = tripAddons;
        let billAddons = [];

        tripbillAddons.forEach(addon => {
            const ratingsName = [addon.addon_name, addon.addon_name_arabic] || "Others";
            const addonName = addon.addon_name;

            const subTotal = addon.price_per_quantity && addon.quantity
                ? Number(addon.price_per_quantity) * Number(addon.quantity)
                : 0;

            const subAddon = {
                addon_subcategory_id: addon.sub_addon_id,
                subAddon_name: [addon.sub_category_name, addon.sub_category_name_arabic] || "NA",
                price: addon.price_per_quantity ? Number(addon.price_per_quantity).toFixed(2) : '0.00',
                quantity: addon.quantity || 0,
                total_price: subTotal.toFixed(2),
                image: addon.image || null
            };

            const existingAddon = billAddons.find(item => item.addon_name[0] === addonName);
            if (existingAddon) {
                existingAddon.subAddons.push(subAddon);
                existingAddon.total_subaddon_amount += subTotal;
            } else {
                billAddons.push({
                    addon_id: addon.addon_id,
                    addon_name: ratingsName,
                    total_subaddon_amount: subTotal,
                    subAddons: [subAddon]
                });
            }
        });

        billAddons = billAddons.map(addon => ({
            ...addon,
            total_subaddon_amount: addon.total_subaddon_amount.toFixed(2)
        }));

        let data = ViewTrip[0];

        // let formattedStartTimes = "NA";
        // if (getSlots && getSlots.length > 0) {
        //     formattedStartTimes = getSlots
        //         .map(slot => slot.start_time)
        //         .join(", ");
        // }

        let formattedStartTimes = "NA";
        if (getSlots && getSlots.length > 0) {
            formattedStartTimes = getSlots
                .map(slot => moment(slot.start_time, "HH:mm:ss").format("hh:mm A")) // Convert to 12-hour format
                .join(", ");
        }

        const formated_date = moment(data.date).format("MMM DD, YYYY") + " at " + formattedStartTimes;

        const trip_arr = {
            add_status: add_status,
            customer_id: data.customer_id,
            add_status_label: "0 = not added, 1=added",
            trip_id: data.trip_id,
            advertisement_type: data.advertisement_type,
            random_booking_id: data.random_booking_id,
            trip_status: data.trip_status,
            trip_status_label: data.trip_status == 0 ? "Pending" : data.trip_status == 1 ? "Ongoing" : data.trip_status == 2 ? "Completed" : "NA",
            captain_name_english: data.captain_name_english,
            pickup_point: data.pickup_point,
            latitude: data.latitude,
            longitude: data.longitude,
            owner_company_name: data.owner_company_name,
            owner_name: data.name,
            f_name: data.f_name,
            l_name: data.l_name,
            image: data.image,
            booking_time: moment(data.booking_time, "HH:mm:ss").format("hh:mm"),
            date: moment(data.date).format("MMM DD, YYYY"),
            // formated_date: moment(data.date).format("MMM DD, YYYY") + " at " + moment(data.booking_time, "HH:mm:ss").format("hh:mm"),
            formated_date: moment(data.date).format("MMM DD, YYYY") + " at " + formattedStartTimes,
            hours: data.hours,
            hours_price: data.hours_price,
            price_per_hour: data.price_per_hour,
            addon_total_amount: data.addon_total_amount,
            total_amount: data.total_amount,
            captain_fee: data.captain_fee,
            selected_addons: groupedAddons.length > 0 ? groupedAddons : "NA",
            bill_addons: billAddons,
            boat_name_english: data.boat_name_english,
            boat_registration_number: data.boat_registration_number,
            boat_brand: data.boat_brand,
            toilet: data.toilet,
            cabins: data.cabins,
            boat_capacity: data.boat_capacity,
            boat_size: data.boat_size,
            boat_year: data.boat_year,
            ticket_count: ticket_count,
            discount: data.discount,
            coupon_discount: data.coupon_discount,
            coupon_code: data.coupon_code || "NA",
            destination: [data.destination_english, data.destination_arabic],
            slots: getSlots.length > 0 ? getSlots : "NA",
        };

        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, trip_arr: trip_arr });

    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
            key: '2'
        });
    }
};
const deleteUnavailabilty = async (request, response) => {
    const { boat_type, unavailability_id, user_id, date } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!boat_type) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'boat_type' });
        }
        if (!date) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'date' });
        }
        if (boat_type == 2) {
            if (!unavailability_id) {
                return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'unavailability_id' });
            }
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 2 OR user_type = 3)";
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
        }
        if (CheckUser[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }
        var updateSql = '';
        if (boat_type == 0) {
            updateSql = `UPDATE unavailability_master SET delete_flag = 1 WHERE user_id = ? AND delete_flag = 0 AND date = ? AND unavailability_id = ?`;
            params = [user_id, date, unavailability_id];
        } else {
            updateSql = `UPDATE unavailability_master SET delete_flag = 1 WHERE user_id = ? AND delete_flag = 0 AND date = ? AND boat_type = 1`;
            params = [user_id, date];
        }
        connection.query(updateSql, params, async (error, deleteResult) => {
            if (error) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
            }
            return response.status(200).json({ success: true, msg: languageMessage.deleteUnavailability });
        });

    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}

const cancelTripStatusOwner = async (request, response) => {
    const { user_id, trip_booking_id, cancle_reason } = request.body
    try {
        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }
        if (!cancle_reason) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'cancle_reason'
            });
        }

        if (!trip_booking_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'trip_booking_id'
            });
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type = 3`;
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgUserNotFound
            });
        }

        if (CheckUser[0].active_flag === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.accountdeactivated,
                active_status: 0
            });
        }
        const CheckBooking = await new Promise((resolve, reject) => {
            const query = `SELECT trip_booking_id, cancle_status FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0`;
            connection.query(query, [trip_booking_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckBooking.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.bookingNotFound
            });
        }

        if (CheckBooking[0].cancle_status == 1) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.tripAlreadyCancelled
            });
        }

        const updateStatus = await new Promise((resolve, reject) => {
            let updatestatus = "UPDATE trip_booking_master SET cancle_status = 1, cancle_reason = ? WHERE trip_booking_id = ? AND  delete_flag = 0"
            connection.query(updatestatus, [cancle_reason, trip_booking_id], (err, res) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(res)
                }
            })
        })

        if (updateStatus.affectedRows > 0) {

            const updateSlotStatus = await new Promise((resolve, reject) => {
                let updatestatus = "UPDATE trip_booking_slots_master SET delete_flag = 1 WHERE trip_booking_id = ? AND  delete_flag = 0"
                connection.query(updatestatus, [trip_booking_id], (err, res) => {
                    if (err) {
                        reject(err)
                    } else {
                        resolve(res)
                    }
                })
            })

            if (updateSlotStatus.affectedRows > 0) {
                return response.status(200).json({ success: true, msg: languageMessage.msgtripCancelled })
            }

            return response.status(200).json({ success: true, msg: languageMessage.msgtripCancelled })

        }

    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
        });
    }
}

const addToCalander = async (request, response) => {
    const { trip_booking_id, user_id, date } = request.body
    try {
        if (!date) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'date'
            });
        }

        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }

        if (!trip_booking_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'trip_booking_id'
            })
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type = 3`;
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgUserNotFound
            });
        }

        if (CheckUser[0].active_flag === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.accountdeactivated,
                active_status: 0
            });
        }
        const CheckBooking = await new Promise((resolve, reject) => {
            const query = `SELECT trip_booking_id, cancle_status FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0`;
            connection.query(query, [trip_booking_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckBooking.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.bookingNotFound
            });
        }

        const update = await new Promise((resolve, reject) => {
            let addtocalander = "INSERT INTO calender_master (user_id, trip_booking_id, date, createtime, updatetime) VALUES(?,?,?,now(),now())"
            connection.query(addtocalander, [user_id, trip_booking_id, date], (err, res) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(res)
                }
            })
        })

        if (update.affectedRows > 0) {
            return response.status(200).json({ success: true, msg: languageMessage.tripAddedToCalenderSuccessfully })
        }


    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
        });
    }
}

//get add to calandar 
const getCalendarDates = async (request, response) => {
    const { user_id } = request.query
    try {
        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type = 3`;
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgUserNotFound
            });
        }

        if (CheckUser[0].active_flag === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.accountdeactivated,
                active_status: 0
            });
        }

        const getSql = await new Promise((resolve, reject) => {
            let sql = "SELECT trip_booking_id, user_id, date, createtime FROM calender_master WHERE delete_flag = 0 AND user_id = ?"
            connection.query(sql, [user_id], (err, res) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(res)
                }
            })
        })

        let dateArray = []
        let dateAndtripArray = []

        if (getSql.length == 0) {
            return response.status(200).json({ success: true, msg: languageMessage.msgDataNotFound, dateArray, dateAndtripArray })
        }

        for (let data of getSql) {
            dateArray.push({
                date: moment(data.date).format("YYYY-MM-DD")
            })
        }

        for (let data1 of getSql) {
            dateAndtripArray.push({
                trip_booking_id: data1.trip_booking_id,
                date: moment(data1.date).format("YYYY-MM-DD"),
                createtime: data1.createtime
            })
        }

        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, dateArray, dateAndtripArray })


    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
        });
    }
}

const getSelectedTrips = async (request, response) => {
    const { date, user_id } = request.query
    try {
        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }
        if (!date) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'date'
            });
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type = 3`;
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgUserNotFound
            });
        }

        if (CheckUser[0].active_flag === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.accountdeactivated,
                active_status: 0
            });
        }

        const getData = await new Promise((resolve, reject) => {
            let sql = `
SELECT 
    tbm.trip_booking_id, 
    tbm.trip_id, 
    tbm.date, 
    tbm.booking_time, 
    tm.boat_id,
    bm.boat_name_english, bm.boat_name_arabic
FROM 
    trip_booking_master tbm
JOIN 
    trip_master tm ON tm.trip_id = tbm.trip_id
JOIN 
    boat_master bm ON bm.boat_id = tm.boat_id
WHERE 
    tbm.date = ? 
    AND tbm.delete_flag = 0 
    AND tm.delete_flag = 0 
    AND bm.delete_flag = 0
`;

            connection.query(sql, [date], (err, res) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(res)
                }
            })

        })

        if (getData.length == 0) {
            return response.status(200).json({ success: true, msg: languageMessage.msgDataNotFound, tripArray: [] })
        }

        getData.forEach(item => {
            item.booking_time = moment(item.booking_time, "hh:mm:ss").format("hh:mm A")
        })

        return response.status(200).json({ success: true, msg: languageMessage.msgDataNotFound, tripArray: getData })

    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
        });
    }
}

const getAllTripTypes = async (request, response) => {
    const { user_id } = request.query
    try {
        if (!user_id) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msg_empty_param,
                key: 'user_id'
            });
        }

        const CheckUser = await new Promise((resolve, reject) => {
            const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type IN (2,3)`;
            connection.query(query, [user_id], (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
        });

        if (CheckUser.length === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.msgUserNotFound
            });
        }

        if (CheckUser[0].active_flag === 0) {
            return response.status(200).json({
                success: false,
                msg: languageMessage.accountdeactivated,
                active_status: 0
            });
        }

        const tripTypes = await new Promise((resolve, reject) => {
            let sql = "SELECT trip_type_id, name_english, name_arabic, createtime FROM trip_type_master WHERE delete_flag = 0 ORDER BY createtime DESC";
            connection.query(sql, (err, res) => {
                if (err) {
                    reject(err)
                } else {
                    resolve(res)
                }
            })
        })

        if (tripTypes.length == 0) {
            return response.status(200).json({ success: true, msg: languageMessage.msgDataNotFound, tripTypes: [] });
        }

        tripTypes.forEach(item => {
            item.name_english = [item.name_english, item.name_arabic];
            item.createtime = moment(item.createtime).format("DD-MM-YYYY hh:mm A");
        })

        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, tripTypes });

    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
        });
    }
}

//File upload to directory 
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, './server/uploads');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });
const fileUpload = async (request, response) => {
    const image = request.file ? request.file : null;

    if (!image) {
        return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'image' });
    }

    try {
        // Get the path of the uploaded image
        const imagePath = `https://myboatonline.com/app/server/uploads/${image.filename}`;

        return response.status(200).json({
            success: true,
            msg: languageMessage.ImageUploaded,
            image_path: imagePath
        });
    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};

// Chat with other user 
const userChatStatus = async (request, response) => {
    const { user_id, other_user_id } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!other_user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'other_user_id' });
        }
        const checkUserQuery = 'SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0';
        connection.query(checkUserQuery, [user_id], async (err, userRes) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (userRes.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (userRes[0].active_flag == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
            }
            const checkOtherUser = 'SELECT user_id, active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0';
            connection.query(checkOtherUser, [other_user_id], async (err1, res1) => {
                if (err1) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err1.message });
                }
                if (res1.length == 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
                }
                if (res1[0].active_flag == 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
                }
                const check = 'SELECT * FROM chat_status_master WHERE user_id = ? AND delete_flag = 0';
                connection.query(check, [user_id], async (err2, res2) => {
                    if (err2) {
                        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err2.message })
                    }
                    if (res2.length > 0) {
                        const update = 'UPDATE chat_status_master SET other_user_id = ?, updatetime = NOW() WHERE user_id = ? AND delete_flag= 0';
                        connection.query(update, [other_user_id, user_id], async (updateErr, updateRes) => {
                            if (updateErr) {
                                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err1.message })
                            }
                            if (updateRes.affectedRows > 0) {
                                return response.status(200).json({ success: true, msg: languageMessage.msgDataFound });
                            }
                        })
                    }
                    else {
                        const insert = 'INSERT INTO chat_status_master (user_id, other_user_id, createtime, updatetime) VALUES(?, ?, NOW(), NOW())';
                        connection.query(insert, [user_id, other_user_id], async (insertErr, insertRes) => {
                            if (insertErr) {
                                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: insertErr.message })
                            }
                            if (insertRes.affectedRows > 0) {
                                return response.status(200).json({ success: true, msg: languageMessage.msgDataFound })
                            }
                        });
                    }
                })
            })

        });
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}

// get user active status 
const getActiveStatus = async (request, response) => {
    const { user_id, other_user_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!other_user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'other_user_id' });
        }
        const checkUserQuery = 'SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0';
        connection.query(checkUserQuery, [user_id], async (err, userRes) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (userRes.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (userRes[0].active_flag == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
            }
            const checkOtherUser = 'SELECT user_id, active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0';
            connection.query(checkOtherUser, [other_user_id], async (err1, res1) => {
                if (err1) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err1.message });
                }
                if (res1.length == 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
                }
                if (res1[0].active_flag == 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
                }
                const sql = 'SELECT chat_status_id FROM chat_status_master WHERE other_user_id =? AND user_id = ? AND delete_flag = 0';
                connection.query(sql, [user_id, other_user_id], async (err2, res2) => {
                    if (err2) {
                        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err2.message });
                    }
                    let status = res2.length > 0 ? true : false
                    return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, status: status });
                });
            });
        });

    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}

const checkCouponCode = async (request, response) => {
    const { coupon_code, user_id } = request.query
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!coupon_code) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'coupon_code' });
        }

        const checkUserQuery = 'SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0'
        connection.query(checkUserQuery, [user_id], (err, userRes) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (userRes.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (userRes[0].active_flag == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
            }

            const checkCouponCodeSql = "SELECT coupon_code FROM coupon_master WHERE coupon_code = ? AND delete_flag = 0"
            connection.query(checkCouponCodeSql, [coupon_code], (err, res) => {
                if (err) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message })
                }

                if (res.length > 0) {
                    return response.status(200).json({ success: true, msg: languageMessage.couponExist, exist_status: false })
                } else {
                    return response.status(200).json({ success: true, exist_status: true })
                }
            })


        })

    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}

const fetchOwnerId = async (user_id) => {
    return new Promise((resolve, reject) => {
        const sql = `SELECT owner_id FROM user_master WHERE user_id = ? AND delete_flag = 0`
        connection.query(sql, [user_id], (err, result) => {
            if (err) reject(err)
            resolve(result[0].owner_id)
        })
    })
}

// const getBoatsByAvailability = async (request, response) => {
//     const { user_id, user_type } = request.query
//     try {
//         // ---------- Validation ----------
//         if (!user_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "user_id" });
//         if (!user_type) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "user_type" });

//         // ---------- Get owner_id ----------
//         let owner_id = user_id;
//         if (user_type == 2) {
//             owner_id = await fetchOwnerId(user_id)
//         }

//         // ---------- Validate Owner ----------
//         const [ownerInfo] = await new Promise((resolve, reject) => {
//             const sql = `SELECT owner_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0`
//             connection.query(sql, [owner_id], (err, result) => {
//                 if (err) reject(err);
//                 else resolve(result);
//             })
//         })

//         if (!ownerInfo) return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
//         if (ownerInfo.active_flag == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
//         }

//         // ---------- Fetch Boats ----------
//         const boats = await new Promise((resolve, reject) => {
//             const sql = `SELECT boat_id, boat_name_english FROM boat_master WHERE user_id = ? AND delete_flag = 0`
//             connection.query(sql, [owner_id], (err, result) => {
//                 if (err) reject(err)
//                 else resolve(result)
//             })
//         })

//         if (boats.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgNoBoatsFound, boat_array: [] })
//         }

//         const givenDate = moment(date, "YYYY-MM-DD");
//         const dayOfWeek = givenDate.day(); // 0=Sunday, 5=Friday, 6=Saturday

//         let availableBoats = [];

//         for (const boat of boats) {
//             const trips = await new Promise((resolve, reject) => {
//                 const sql = `
//                     SELECT trip_date, dates 
//                     FROM trip_master 
//                     WHERE boat_id = ? AND delete_flag = 0
//                 `;
//                 connection.query(sql, [boat.boat_id], (err, result) => {
//                     if (err) reject(err);
//                     else resolve(result);
//                 })
//             });

//             let isAvailable = true;

//             for (const trip of trips) {
//                 if (trip.trip_date == 0) {
//                     // All-day trip → boat is always unavailable
//                     isAvailable = false;
//                     break;
//                 } else if (trip.trip_date == 1) {
//                     // Check specific dates
//                     if (trip.dates) {
//                         const tripDates = trip.dates.split(",").map(d => d.trim());
//                         if (tripDates.includes(date)) {
//                             isAvailable = false;
//                             break;
//                         }
//                     }
//                 } else if (trip.trip_date == 3) {
//                     // Weekends only
//                     if (dayOfWeek == 0 || dayOfWeek == 5 || dayOfWeek == 6) {
//                         isAvailable = false;
//                         break;
//                     }
//                 }
//             }

//             if (isAvailable) {
//                 availableBoats.push(boat);
//             }
//         }

//         return response.status(200).json({
//             success: true,
//             msg: languageMessage.msgDataFound,
//             boat_array: availableBoats
//         });

//     } catch (error) {
//         console.error("Error in getBoatsByAvailability:", error);
//         return response.status(500).json({
//             success: false,
//             msg: languageMessage.internalServerError,
//             error: error.message
//         });
//     }
// }

const getBoatsByAvailability = async (request, response) => {
    const { user_id, user_type } = request.query;
    try {
        // ---------- Validation ----------
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "user_id" });
        }
        if (!user_type) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "user_type" });
        }

        // ---------- Get owner_id ----------
        let owner_id = user_id;
        if (user_type == 2) {
            owner_id = await fetchOwnerId(user_id); // your helper function
        }

        // ---------- Validate Owner ----------
        const [ownerInfo] = await new Promise((resolve, reject) => {
            const sql = `SELECT user_id, active_flag 
                         FROM user_master 
                         WHERE user_id = ? AND delete_flag = 0`;
            connection.query(sql, [owner_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });

        if (!ownerInfo) {
            return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
        }
        if (ownerInfo.active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_flag: 0 });
        }

        // ---------- Fetch Boats ----------
        const boats = await new Promise((resolve, reject) => {
            const sql = `SELECT boat_id, boat_name_english 
                         FROM boat_master 
                         WHERE user_id = ? AND delete_flag = 0`;
            connection.query(sql, [owner_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });

        if (boats.length === 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgNoBoatsFound, boat_array: [] });
        }

        // ---------- Filter Boats having trips ----------
        const availableBoats = [];
        for (const boat of boats) {
            const trips = await new Promise((resolve, reject) => {
                const sql = `SELECT trip_id 
                             FROM trip_master 
                             WHERE boat_id = ? AND delete_flag = 0 LIMIT 1`;
                connection.query(sql, [boat.boat_id], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });

            if (trips.length > 0) {
                availableBoats.push(boat);
            }
        }

        return response.status(200).json({
            success: true,
            msg: availableBoats.length ? languageMessage.msgDataFound : languageMessage.msgNoBoatsFound,
            boat_array: availableBoats
        });

    } catch (error) {
        console.error("Error in getBoatsByAvailability:", error);
        return response.status(500).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message
        });
    }
};





module.exports = { fetchCountry, fetchCity, fetchRoles, addBoat, editBoat, deleteBoat, fetchAllBoats, fetchTripType, fetchEquipments, fetchFoodSubCategory, fetchActivity, fetchDestinations, addTrip, addUnavailability, getAllRatings, viewRating, getContent, getContentById, getAllTrips, editTrip, viewTripDetails, deleteTrip, homePageAPI, getWalletDetails, getAddons, getDestinaton, getTripDetails, viewBookingDetails, getHistory, getUnavailabiltyDate, getUnavailabilty, deleteUnavailabilty, cancelTripStatusOwner, addToCalander, getCalendarDates, getSelectedTrips, getAllTripTypes, fileUpload, userChatStatus, getActiveStatus, checkCouponCode, getBoatsByAvailability }
