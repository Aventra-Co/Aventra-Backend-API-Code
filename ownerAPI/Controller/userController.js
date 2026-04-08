const connection = require('../Model/connection.js');
const languageMessage = require('../Controller/languageMessage');
const { generateOTP, getUserData, hashPassword, DeviceTokenStore_1_Signal, fetchUserData } = require('../Controller/function');
const rs = require('randomstring')
const jwt = require('jsonwebtoken');
const moment = require('moment-timezone');
const { mailer, mailerAccountStaffCreate } = require("./MailerApi.js");
var createtime = moment().tz('Asia/kolkata').format('YYYY-MM-DD HH:mm:ss');
var updatetime = moment().tz('Asia/kolkata').format('YYYY-MM-DD HH:mm:ss');
const { getNotificationArrSingleOwner, oneSignalNotificationSendCallOwner } = require('./notification.js')
let key = "MyBoatOwner";
const dotenv = require("dotenv");
dotenv.config();

var user_type = 3;
// Login Api Start 
// const signIn = async (request, response) => {
//     const { username, password, device_type, player_id } = request.body;
//     try {
//         if (!username) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'username' });
//         }
//         if (!password) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' });
//         }
//         if (!device_type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'device_type' });
//         }
//         if (!player_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'player_id' });
//         }
//         const sqlCheck = 'SELECT user_id , login_first_status, f_name , password, active_flag FROM user_master WHERE f_name = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
//         connection.query(sqlCheck, [username], async (err, result) => {
//             if (err) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
//             }
//             if (result.length === 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.userNotRegisterHere });
//             }
//             if (result[0].active_flag === 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
//             }
//             if (result.length > 0) {
//                 const hashedPassword = await hashPassword(password);
//                 var user_id = result[0].user_id;
//                 const query1 = 'SELECT user_id , password FROM user_master WHERE  f_name =? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
//                 connection.query(query1, [username], async (err, data) => {
//                     if (err) {
//                         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
//                     }
//                     if (data.length === 0) {
//                         return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
//                     }
//                     if (data.length > 0) {
//                         if (hashedPassword != data[0].password) {
//                             return response.status(200).json({ success: false, msg: languageMessage.InvalidPassword });
//                         }
//                     }
//                     user_id = data[0].user_id;
//                     DeviceTokenStore_1_Signal(user_id, device_type, player_id, (result) => {
//                     });
//                     // const userDataArray = await getUserData(user_id);
//                     fetchUserData(user_id, async (error, userDataArray) => {
//                         let payload = { subject: userDataArray.email };
//                         let key = 'MyBoatOwner';
//                         const token = jwt.sign(payload, key);
//                         if (userDataArray.length === 0) {
//                             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
//                         }
//                         return response.status(200).json({ success: true, msg: languageMessage.loginSuccessful, token: token, userDataArray });
//                     });

//                 });
//             }
//         });
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
//     }
// }

const signIn = async (request, response) => {
    const { username, password, device_type, player_id } = request.body;
    try {
        // Validate required fields
        if (!username) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'username' });
        if (!password) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' });
        if (!device_type) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'device_type' });
        if (!player_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'player_id' });

        // Check user exists
        const sqlCheck = 'SELECT user_id, login_first_status, f_name, password, active_flag FROM user_master WHERE f_name = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
        connection.query(sqlCheck, [username], async (err, result) => {
            if (err) return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            if (result.length === 0) return response.status(200).json({ success: false, msg: languageMessage.userNotRegisterHere });
            if (result[0].active_flag === 0) return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });

            // Verify password
            const hashedPassword = await hashPassword(password);
            const user_id = result[0].user_id;
            const isFirstLogin = result[0].login_first_status === 0;

            const query1 = 'SELECT user_id, password FROM user_master WHERE f_name = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
            connection.query(query1, [username], async (err, data) => {
                if (err) return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
                if (data.length === 0) return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
                if (hashedPassword != data[0].password) return response.status(200).json({ success: false, msg: languageMessage.InvalidPassword });

                // Update first login status
                if (isFirstLogin) {
                    const updateQuery = 'UPDATE user_master SET login_first_status = 1 WHERE user_id = ?';
                    connection.query(updateQuery, [user_id], (updateErr) => {
                        if (updateErr) console.error('Error updating login_first_status:', updateErr);
                    });
                }

                // Store device token
                DeviceTokenStore_1_Signal(user_id, device_type, player_id, () => {
                    // Send welcome notification if first login
                    if (isFirstLogin) {
                        const action = "welcome";
                        const action_id = user_id;
                        const title = "Welcome!";
                        const message = "Welcome to Aventra";
                        const action_data = { user_id: user_id, other_user_id: user_id, action_id, action };

                        // Use existing notification functions exactly as they are
                        getNotificationArrSingleOwner(
                            user_id,
                            user_id,
                            action,
                            action_id,
                            title, title, title, title, title,
                            message, message, message, message, message,
                            action_data,
                            (notificationResult) => {
                                if (notificationResult && notificationResult.player_id) {
                                    oneSignalNotificationSendCallOwner([notificationResult]);
                                }
                            }
                        );
                    }

                    // Fetch user data and respond
                    fetchUserData(user_id, (error, userDataArray) => {
                        if (error || userDataArray.length === 0) {
                            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
                        }

                        const token = jwt.sign({ subject: userDataArray.email }, 'MyBoatOwner');
                        return response.status(200).json({
                            success: true,
                            msg: languageMessage.loginSuccessful,
                            token: token,
                            userDataArray
                        });
                    });
                });
            });
        });
    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};


// Forgot Password And Send otp
const forgotPassword = async (request, response) => {
    const { email } = request.body;
    try {
        if (!email) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "email" });
        }
        var otp = await generateOTP(6);
        var sql = "SELECT user_id, user_type,name,active_flag FROM user_master WHERE email = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)";
        connection.query(sql, [email], (err, result) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, err: err.message });
            }

            if (result.length > 0) {

                if (result[0].active_flag === 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
                } else {
                    var user_type = result[0].user_type;
                    var user_id = result[0].user_id;
                    var sqlinsert = "INSERT INTO forgot_password_master (user_id, user_type, email, otp, createtime, updatetime) VALUES (?, ?, ?, ?, now(), now())";
                    connection.query(
                        sqlinsert,
                        [user_id, user_type, email, otp],
                        (errorsql, data) => {
                            if (errorsql) {
                                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, errorsql });
                            }
                            fetchUserData(result[0].user_id, async (error, userDataArray) => {
                                if (error) {
                                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                                }
                                // otp send start
                                var useremail = email;
                                var fromName = result[0].name;
                                var app_name = process.env.APP_NAME_WEBSERVISE;
                                var message = "Your " + process.env.APP_NAME_WEBSERVISE + " forgot password otp is :";
                                var subject = "Forgot Password";
                                var title = "Forgot Password";
                                const app_logo = process.env.APP_LOGO;
                                await mailer(useremail, fromName, app_name, message, subject, title, app_logo, otp).then(async (data) => {
                                    if (data.status === "yes") {
                                        return response.status(200).json({ success: true, msg: languageMessage.otpsend, userDataArray, data: data });
                                    }
                                });
                            });
                        }
                    );
                }

            } else {
                return response.status(200).json({ success: false, msg: languageMessage.emailNotFound });
            }

        });
    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error,
        });
    }
};
//Forgot Password Resend Otp ...
//Forgot Password Resend Otp ...
const forgotPasswordResendOtp = async (request, response) => {
    const { user_id } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        var otp = await generateOTP(6);
        const updatetime = new Date();
        const sqlCheck = `SELECT user_id, email, mobile, f_name, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0  AND (user_type = 3 OR user_type = 2)`;
        connection.query(sqlCheck, [user_id], async (error, userResult) => {
            if (error) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
            }
            if (userResult.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (userResult[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            const sqlUpdate = `UPDATE forgot_password_master SET otp = ?, updatetime = ? WHERE user_id = ? AND delete_flag = 0  AND (user_type = 3 OR user_type = 2) AND otp_verified = 0`;
            connection.query(sqlUpdate, [otp, updatetime, user_id], async (error, updateResult) => {
                if (error) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
                }
                fetchUserData(user_id, async (error, userDataArray) => {
                    if (error) {
                        return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                    }
                    const useremail = userResult[0].email;
                    const fromName = userResult[0].name;
                    const app_name = process.env.APP_NAME_WEBSERVISE;
                    const message = `Your ${app_name} forgot password OTP is:`;
                    const subject = "Forgot Password";
                    const title = "Forgot Password";
                    const app_logo = process.env.APP_LOGO;
                    await mailer(useremail, fromName, app_name, message, subject, title, app_logo, otp).then((data) => {
                        if (data.status === "yes") {
                            return response.status(200).json({ success: true, msg: languageMessage.otpsend, userDataArray });
                        } else {
                            return response.status(200).json({ success: false, msg: languageMessage.errorSendingEmail });
                        }
                    });
                });
            });
        });
    } catch (error) {
        return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message
        });
    }
};
//Forgot Password otp verify....
const forgotPasswordOtpVerify = async (request, response) => {
    const { user_id, otp } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!otp) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'otp' });
        }
        const sqlCheck = 'SELECT user_id , active_flag FROM  user_master WHERE user_id =? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2) ';
        connection.query(sqlCheck, [user_id], async (err, result) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (result.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (result[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            var checkOtp = 'SELECT otp FROM forgot_password_master WHERE user_id = ? AND otp =? AND (user_type = 3 OR user_type = 2) AND otp_verified = 0 ';
            connection.query(checkOtp, [user_id, otp], async (err, data) => {
                if (err) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
                }
                if (data.length > 0) {
                    let otp_verified = 1;
                    const updateSql = 'UPDATE forgot_password_master SET otp_verified = ?, updatetime = ? WHERE user_id =? AND (user_type = 3 OR user_type = 2) AND delete_flag = 0';
                    connection.query(updateSql, [otp_verified, updatetime, user_id], async (error, info) => {
                        if (error) {
                            return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
                        }
                        if (info.affectedRow != 0) {
                            fetchUserData(user_id, async (error, userDataArray) => {
                                if (error) {
                                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                                }
                                return response.status(200).json({ success: true, msg: languageMessage.otpverifysuccess, userDataArray });
                            });
                        } else {
                            return response.status(200).json({ success: false, msg: languageMessage.otpverifyUnsuccess, info: info });
                        }
                    });
                }
                else {
                    return response.status(200).json({ success: false, msg: languageMessage.wrongotpsend });
                }
            });
        });
    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}
// Forgot Password Otp Verify End..........
// chanage Password start.....
const changePassword = async (request, response) => {
    const { user_id, current_password, new_password } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!current_password) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'current_password' });
        }
        if (!new_password) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'new_password' });
        }
        var sqlCheck = 'SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
        connection.query(sqlCheck, [user_id], async (err, result) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (result.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (result[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            if (current_password == new_password) {
                return response.status(200).json({ success: false, msg: languageMessage.notSamePassword });
            }
            var sqlForget = 'SELECT password FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
            connection.query(sqlForget, [user_id], async (err, data) => {
                if (err) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
                }
                if (data.length === 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
                }
                var user_password = data[0].password;
                const current_password_set = await hashPassword(current_password);
                if (user_password == current_password_set) {
                    const new_pass = await hashPassword(new_password);
                    var updateSql = 'UPDATE user_master SET password=?, updatetime = ? WHERE user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
                    connection.query(updateSql, [new_pass, updatetime, user_id], async (err, queryResult) => {
                        if (err) {
                            return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                        }
                        if (queryResult.affectedRows > 0) {
                            fetchUserData(user_id, async (error, userDataArray) => {
                                if (error) {
                                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                                }
                                if (userDataArray.length == 0) {
                                    return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, userDataArray: userDataArray });
                                }
                                return response.status(200).json({ success: true, msg: languageMessage.forgotNewpasswordUpdate, userDataArray: userDataArray });
                            });
                        }
                    });
                }
                else {
                    return response.status(200).json({ success: false, msg: languageMessage.currentNotCorrect });
                }
            });
        });
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}
// chanage Password end.....
//Delete Account start....
const deleteUserAccount = async (request, response) => {
    const { user_id, reason } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
        }
        if (!reason) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'reason' })
        }
        let checkUser = "SELECT user_id , active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)";
        connection.query(checkUser, [user_id], async (err, res) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message })
            }
            if (res.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
            }
            if (res[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
            }
            let DeleteUserAccountSql = "UPDATE user_master SET delete_reason = ? , delete_flag = 1, updatetime = ? WHERE user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)";
            connection.query(DeleteUserAccountSql, [reason, updatetime, user_id], async (error, result) => {
                if (error) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
                }
                if (result.affectedRows === 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.deleteAccountUnSuccessfully })
                }
                return response.status(200).json({ success: true, msg: languageMessage.deleteAccountSuccessfully })
            });
        });
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
//Delete Account end....
// Contact us start....
//Add contact us
const contactUsWithAdmin = async (request, response) => {
    const { user_id, name, email, message } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!name) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'name' });
        }
        if (!message) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'message' });
        }
        const checkUser = 'SELECT user_id, active_flag FROM  user_master WHERE  user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
        connection.query(checkUser, [user_id], async (err, res) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (res.length == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (res[0].active_flag == 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            const insertSql = 'INSERT INTO contact_us_master (user_id, name, email, message, createtime, updatetime) VALUES(?, ?, ?, ?, ?, ?)'
            connection.query(insertSql, [user_id, name, email, message, createtime, updatetime], async (err1, res1) => {
                if (err1) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err1.message });
                }
                if (res1.affectedRows === 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.ContactNotSend });
                }
                if (res1.affectedRows > 0) {
                    return response.status(200).json({ success: true, msg: languageMessage.ContactUsSend });
                }
            });
        });
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}
// contact us end....
// Edit Profile start..
const editProfile = async (request, response) => {
    let { user_id, username, full_name, email, mobile, dob, gender, merchant_id, owner_company_name } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
        }
        if (!username) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'username   ' })
        }
        if (!full_name) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'full_name' })
        }
        if (!email) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' })
        }
        if (!mobile) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'mobile' })
        }
        if (!dob) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'dob' })
        }
        if (!gender) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'gender' })
        }
        if (!merchant_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'merchant_id' })
        }
        if (!owner_company_name) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_company_name' })
        }
        let image = request.file ? request.file.filename : null;
        let checkOwner = await new Promise((resolve, reject) => {
            let check = "SELECT user_id , mobile, image,active_flag FROM user_master WHERE delete_flag = 0 AND user_id = ?";
            connection.query(check, [user_id], async (error, result) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(result)
                }
            })
        });
        if (checkOwner.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        if (checkOwner[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
        }
        let checkOwnerExist = await new Promise((resolve, reject) => {
            let check = "SELECT user_id , mobile, image FROM user_master WHERE mobile = ? AND delete_flag = 0 AND user_id != ?";
            connection.query(check, [mobile, user_id], async (error, result) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(result)
                }
            })
        });
        if (checkOwnerExist.length > 0) {
            return response.status(200).json({ success: false, msg: languageMessage.mobileAlreadyExist, key: 'exist' })
        }
        if (image == null) {
            image = checkOwner[0].image;
        }
        let AddOwner = await new Promise((resolve, reject) => {
            let addOwner = "UPDATE user_master SET f_name = ? , l_name = ?,mobile = ? , name = ? , email = ?, dob = ?, gender = ?, merchant_id = ?, owner_company_name = ?, image = ? WHERE user_id = ?";
            let value = [username, full_name, mobile, full_name, email, dob, gender, merchant_id, owner_company_name, image, user_id]
            connection.query(addOwner, value, async (err, res) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(res)
                }
            })
        });
        if (AddOwner.affectedRows == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.internalServerError, key: '1' })
        }
        fetchUserData(user_id, async (error, userDataArray) => {
            if (userDataArray.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
            }
            return response.status(200).json({ success: true, msg: languageMessage.profileUpdateSuccessfully, userDataArray: userDataArray });
        });

    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// edit profile end...
//Working Api End =====================================================================================================================================================================================================
//SignUp...
const signUp = async (request, response) => {
    const { f_name, l_name, email, mobile, role_id, country_id, city_id, dob, gender, user_type, password, player_id, device_type } = request.body;
    try {
        if (!email) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' });
        }
        if (!password) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' });
        }
        if (!f_name) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'f_name' });
        }
        if (!l_name) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'l_name' });
        }
        if (!mobile) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'mobile' });
        }
        if (!country_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'country_id' });
        }
        if (!city_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'city_id' });
        }
        if (!role_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'role' });
        }
        if (!gender) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'gender' });
        } if (!dob) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'dob' });
        }
        if (!user_type) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_type' });
        }
        if (!player_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'player_id' });
        }
        if (!device_type) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'device_type' });
        }
        var otp = 123456;
        const sqlCheckUser = 'SELECT user_id,f_name,l_name, email, otp_verify FROM user_master WHERE mobile= ? AND delete_flag = 0 AND user_type = 2';
        connection.query(sqlCheckUser, [mobile], async (err, info) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (info.length > 0) {
                if (info[0].otp_verify == 1) {
                    return response.status(200).json({ success: false, msg: languageMessage.alreadyRegistered })
                }
                let hasPassword = await hashPassword(password)
                var sql = "UPDATE user_master SET otp=?,password = ?, country_id = ?, city_id = ?, role_id = ?, dob = ?, gender = ?,  updatetime=? WHERE mobile=? AND delete_flag=0";
                connection.query(sql, [otp, hasPassword, country_id, city_id, role_id, dob, gender, updatetime, mobile], async (error, queryResult) => {
                    if (error) {
                        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '1' });
                    }
                    if (queryResult.affectedRow === 0) {
                        return response.status(200).json({ success: false, msg: languageMessage.signupError });
                    }
                    else {
                        const userDataArray = await getUserData(info[0].user_id);
                        DeviceTokenStore_1_Signal(info[0].user_id, device_type, player_id, (result) => {
                        });
                        let payload = { subject: userDataArray.mobile };
                        key = "123456";
                        const token = jwt.sign(payload, key);
                        return response.status(200).json({ success: true, msg: languageMessage.otpsend, token, userDataArray });
                    }
                });
            }
            else {
                return response.status(200).json({ success: false, msg: languageMessage.userNotRegisterHereAdmin })
            }
        });
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '5' });
    }
};
//OTP verify...
const otpVerify = async (request, response) => {
    const { user_id, otp } = request.body;
    // const token = request.headers['token']?.split(' ')[1];
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!otp) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'otp' });
        }
        const sqlCheckUser = 'SELECT  user_id , active_flag FROM user_master WHERE user_id =? AND delete_flag =0';
        connection.query(sqlCheckUser, [user_id], async (err, result) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (result.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (result[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            const checksql = 'SELECT otp FROM user_master WHERE user_id =? AND otp = ?';
            connection.query(checksql, [user_id, otp], (error, data) => {
                if (error) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                }
                if (data.length > 0) {
                    const updateSql = 'UPDATE user_master SET otp_verify = 1,profile_complete = 1  ,updatetime = ?, signup_step = 2 WHERE user_id = ?';
                    connection.query(updateSql, [updatetime, user_id], async (error, result) => {
                        if (error) {
                            return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                        }
                        if (result.affectedRows > 0) {
                            const userDataArray = await getUserData(user_id);
                            if (userDataArray.length === 0) {
                                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
                            }
                            return response.status(200).json({ success: true, msg: languageMessage.otpverifysuccess, userDataArray });
                        }
                    });
                }
                else {
                    return response.status(200).json({ success: false, msg: languageMessage.wrongotp })
                }
            });
        });
    } catch (error) {
        return response.status(200).json({ success: false, nsg: languageMessage.internalServerError, error: error.message });
    }
}
//Otp Resend....
const otpResend = async (request, response) => {
    const { user_id } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        var otp = 123456;
        const sqlCheckUser = 'SELECT user_id , f_name, email,active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0';
        const value = [user_id];
        connection.query(sqlCheckUser, value, async (err, result) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (result.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (result[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            var sqlUpdate = 'UPDATE user_master set otp = ? , updatetime = ? WHERE user_id = ? AND delete_flag = 0';
            connection.query(sqlUpdate, [otp, updatetime, user_id], async (err, queryResult) => {
                if (err) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError });
                }
                if (queryResult.affectedRows > 0) {
                    const userDataArray = await getUserData(result[0].user_id);
                    if (userDataArray.length === 0) {
                        return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
                    }
                    return response.status(200).json({ success: true, msg: languageMessage.otpResendSuccess, userDataArray });
                }
            });
        })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
}
//Forgot Password And Send otp
//Forgot Change Password start ....
const forgotChangePassword = async (request, response) => {
    const { user_id, new_password } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        if (!new_password) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'new_password' });
        }
        const sqlCheck = 'SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)';
        connection.query(sqlCheck, [user_id], async (err, result) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
            }
            if (result.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            if (result[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
            }
            const hashedPassword = await hashPassword(new_password);
            const changePasswordQuery = "UPDATE user_master SET password = ? WHERE user_id = ? AND delete_flag = 0 AND (user_type = 3 OR user_type = 2)";
            connection.query(changePasswordQuery, [hashedPassword, user_id], (error, res) => {
                if (error) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
                }
                if (res.affectedRows === 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound });
                }
                return response.status(200).json({ success: true, msg: languageMessage.NewPasswordCreatedSuccessfully });
            });
        });
    } catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message });
    }
};
//Forgot Change Password end....
// change mobile
const changeMobile = async (request, response) => {
    const { user_id, current_number, new_number } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
        }
        if (!current_number) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'current number' })
        }
        if (!new_number) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'new_number' })
        }
        let checkUserId = "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
        connection.query(checkUserId, [user_id], async (err, res) => {
            if (err) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message })
            }
            if (res.length === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
            }
            if (res[0].active_flag === 0) {
                return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
            }
            let checkCurrentNumber = "SELECT user_id, mobile FROM user_master WHERE mobile = ? AND user_id = ?";
            connection.query(checkCurrentNumber, [current_number, user_id], async (err1, res1) => {
                if (err1) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err1.message })
                }
                if (res1.length === 0) {
                    return response.status(200).json({ success: false, msg: languageMessage.mobileInvalid })
                }
                let changeNumber = "UPDATE user_master SET mobile = ? , updatetime = ? WHERE user_id = ?";
                connection.query(changeNumber, [new_number, updatetime, user_id], async (error, result) => {
                    if (error) {
                        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
                    }
                    if (result.affectedRow === 0) {
                        return response.status(200).json({ success: false, msg: languageMessage.failedUpdateMobile })
                    }
                    return response.status(200).json({ success: true, msg: languageMessage.mobileChangedsuccessfully })
                })
            })
        })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}


// const addStaff = async (request, response) => {

//     const { user_id, username, fullname, role_id, email, user_type, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, view_boat, manage_boat, manage_property, view_property, password } = request.body;
//     try {
//         if (!user_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
//         }
//         if (!username) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'username' })
//         }
//         if (!fullname) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'fullname' })
//         }
//         if (!role_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'role_id' })
//         }
//         if (!email) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' })
//         }
//         if (!password) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' })
//         }
//         if (!user_type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_type' })
//         }
//         if (!view_home) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_home' })
//         }
//         if (!manage_home) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_home' })
//         }
//         if (!view_my_add) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_my_add' })
//         }
//         if (!manage_my_add) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_my_add' })
//         }
//         if (!chat) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'chat' })
//         }
//         if (!view_boat) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_boat' })
//         }
//         if (!manage_boat) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_boat' })
//         }
//         if (!view_unavailability) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_unavailability' })
//         }
//         if (!manage_unavailability) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_unavailability' })
//         }
//         if (!view_my_wallet) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_my_wallet' })
//         }
//         if (!view_history) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_history' })
//         }
//         if (!view_property) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_property' })
//         }
//         if (!manage_property) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_property' })
//         }

//         let otp_verify = 1
//         let profile_complete = 1
//         // var owner_id = (user_id
//         const staff_id = request.file ? request.file.filename : null;
//         let checkUser = "SELECT mobile FROM user_master WHERE f_name = ? AND delete_flag = 0 AND owner_id = ?";
//         connection.query(checkUser, [username, user_id], async (error, result) => {
//             if (error) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
//             }
//             if (result.length > 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.usernameNotRegistered, key: 'username' })
//             }
//             const new_pass = await hashPassword(password);
//             let InsertData = "INSERT INTO user_master(password,owner_id ,f_name , l_name, name, role_id, user_type, email, staff_id, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history , manage_boat,view_boat, createtime, updatetime,otp_verify, profile_complete, staff_add_by, manage_property, view_property) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1?,?)";
//             let value = [new_pass, user_id, username, fullname, fullname, role_id, user_type, email, staff_id, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, manage_boat, view_boat, createtime, updatetime, otp_verify, profile_complete, manage_property, view_property]
//             connection.query(InsertData, value, async (InsertError, InsertResult) => {
//                 if (InsertError) {
//                     return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: InsertError.message })
//                 }
//                 if (InsertResult.affectedRow == 0) {
//                     return response.status(200).json({ success: false, msg: languageMessage.StaffAddError, key: '1' })
//                 } else {
//                     const title = "Account Created Safff";
//                     const app_name = "Aventra";
//                     const app_logo = "https://aventra-co.com/app/server/logo/logo.png";
//                     const mailRes = await mailerAccountStaffCreate(
//                         app_name,
//                         fullname,
//                         title,
//                         username,
//                         email,
//                         password,
//                         app_logo
//                     );
//                     if (mailRes.status === "yes") {
//                         return response.status(200).json({ success: true, msg: languageMessage.StaffAdded })
//                     } else {
//                         return response.status(200).json({ success: false, msg: languageMessage.StaffAddError, key: '2' })
//                     }
//                 }
//             })
//         })
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
//     }
// }

const addStaff = async (request, response) => {

    const { user_id, username, fullname, role_id, email, user_type, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, view_boat, manage_boat, manage_property, view_property, password } = request.body;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
        }
        if (!username) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'username' })
        }
        if (!fullname) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'fullname' })
        }
        if (!role_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'role_id' })
        }
        if (!email) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' })
        }
        if (!password) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' })
        }
        if (!user_type) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_type' })
        }
        if (!view_home) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_home' })
        }
        if (!manage_home) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_home' })
        }
        if (!view_my_add) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_my_add' })
        }
        if (!manage_my_add) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_my_add' })
        }
        if (!chat) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'chat' })
        }
        if (!view_boat) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_boat' })
        }
        if (!manage_boat) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_boat' })
        }
        if (!view_unavailability) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_unavailability' })
        }
        if (!manage_unavailability) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_unavailability' })
        }
        if (!view_my_wallet) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_my_wallet' })
        }
        if (!view_history) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_history' })
        }
        if (!view_property) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_property' })
        }
        if (!manage_property) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_property' })
        }

        let otp_verify = 1
        let profile_complete = 1
        const createtime = new Date()   // ✅ Fix 1: was undefined
        const updatetime = new Date()   // ✅ Fix 2: was undefined
        const staff_id = request.file ? request.file.filename : null;

        let checkUser = "SELECT mobile FROM user_master WHERE f_name = ? AND delete_flag = 0 AND owner_id = ?";
        connection.query(checkUser, [username, user_id], async (error, result) => {
            if (error) {
                return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message })
            }
            if (result.length > 0) {
                return response.status(200).json({ success: false, msg: languageMessage.usernameNotRegistered, key: 'username' })
            }
            const new_pass = await hashPassword(password);

            // ✅ Fix 3: "1?" → "?" for staff_add_by placeholder (27 placeholders)
            let InsertData = "INSERT INTO user_master(password, owner_id, f_name, l_name, name, role_id, user_type, email, staff_id, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, manage_boat, view_boat, createtime, updatetime, otp_verify, profile_complete, staff_add_by, manage_property, view_property) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

            // ✅ Fix 4: added user_id for staff_add_by (now 27 values)
            let value = [new_pass, user_id, username, fullname, fullname, role_id, user_type, email, staff_id, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, manage_boat, view_boat, createtime, updatetime, otp_verify, profile_complete, user_id, manage_property, view_property]

            connection.query(InsertData, value, async (InsertError, InsertResult) => {
                if (InsertError) {
                    return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: InsertError.message })
                }
                if (InsertResult.affectedRows == 0) {  // ✅ Fix 5: affectedRow → affectedRows
                    return response.status(200).json({ success: false, msg: languageMessage.StaffAddError, key: '1' })
                } else {
                    const title = "Account Created Staff";  // ✅ Fix 6: "Safff" → "Staff"
                    const app_name = "Aventra";
                    const app_logo = "https://aventra-co.com/app/server/logo/logo.png";
                    const mailRes = await mailerAccountStaffCreate(
                        app_name,
                        fullname,
                        title,
                        username,
                        email,
                        password,
                        app_logo
                    );
                    if (mailRes.status === "yes") {
                        return response.status(200).json({ success: true, msg: languageMessage.StaffAdded })
                    } else {
                        return response.status(200).json({ success: false, msg: languageMessage.StaffAddError, key: '2' })
                    }
                }
            })
        })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })  // ✅ Fix 7: languageMessages → languageMessage
    }
}

// get all staff details.
const getAllStaff = async (request, response) => {
    const { owner_id } = request.query;
    try {
        if (!owner_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'owner_id' });
        }
        const userCheck = await new Promise((resolve, reject) => {
            let query = "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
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
        let result = await new Promise((resolve, reject) => {
            let fetchStaff = "SELECT um.user_id, um.f_name, um.l_name, um.name ,um.staff_id, um.email, um.mobile , um.role_id, rm.`role_english`, rm.`role_arabic`, rm.`role_french`, rm.`role_italian`, rm.`role_korean` FROM user_master um JOIN role_master rm ON um.role_id = rm.role_id WHERE um.user_type = 2 AND  um.delete_flag = 0 AND rm.delete_flag = 0 AND um.owner_id = ?";
            connection.query(fetchStaff, [owner_id], async (error, info) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(info)
                }
            })
        })
        let staff_arr = [];
        if (result.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, staff_arr: [] })
        }
        for (let data of result) {
            staff_arr.push({
                user_id: data.user_id,
                username: data.f_name,
                fullname: data.l_name,
                name: data.name,
                email: data.email,
                mobile: data.mobile,
                staff_id: data.staff_id,
                role: [data.role_english, data.role_arabic],
            })
        }
        return response.status(200).json({ success: true, msg: languageMessage.msgDataNotFound, staff_arr: staff_arr })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// edit staff details
const editStaffDetails = async (request, response) => {
    const { staff_id, username, fullname, role_id, email, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, manage_boat, view_boat, view_property, manage_property } = request.body;
    try {
        if (!staff_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'staff_id' });
        }
        if (!username) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'username' })
        }
        if (!fullname) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'fullname' })
        }
        if (!role_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'role_id' })
        }
        if (!email) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' })
        }
        if (!view_home) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_home' })
        }
        if (!manage_home) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_home' })
        }
        if (!view_my_add) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_my_add' })
        }
        if (!manage_my_add) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_my_add' })
        }
        if (!chat) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'chat' })
        }
        if (!view_unavailability) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_unavailability' })
        }
        if (!manage_boat) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_boat' })
        }
        if (!view_boat) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_boat' })
        }

        if (!manage_unavailability) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_unavailability' })
        }
        if (!view_my_wallet) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_my_wallet' })
        }
        if (!view_history) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_history' })
        }
        if (!manage_property) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'manage_property' })
        }
        if (!view_property) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'view_property' })
        }
        const userCheck = await new Promise((resolve, reject) => {
            let query = "SELECT user_id , staff_id, active_flag FROM user_master WHERE user_id = ? AND user_type = 2 AND delete_flag = 0";
            connection.query(query, [staff_id], async (error, result) => {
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
        const mobileCheck = await new Promise((resolve, reject) => {
            let query = "SELECT user_id , f_name FROM user_master WHERE f_name = ? AND user_type = 2 AND user_id != ?";
            connection.query(query, [username, staff_id], async (error, result) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(result)
                }
            })
        })
        if (mobileCheck.length > 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        let image = request.file ? request.file.filename : null;
        if (image && image != null) {
            image = request.file.filename;
        }
        else {
            image = userCheck[0].staff_id;
        }
        let Update = await new Promise((resolve, reject) => {
            let updateStaff = "UPDATE user_master SET f_name = ?, l_name = ?, name = ?, staff_id = ?, role_id = ?, email = ?, view_home = ?, manage_home = ?, view_my_add = ?, manage_my_add = ?, chat = ?, view_unavailability = ?, manage_unavailability = ?, view_my_wallet = ?, view_history = ?, manage_boat = ?, view_boat = ?, manage_property = ?, view_property = ? WHERE user_id = ?";
            let value = [username, fullname, fullname, image, role_id, email, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, manage_boat, view_boat, manage_property, view_property, staff_id]
            connection.query(updateStaff, value, async (error, info) => {
                if (error) {
                    reject(error)
                }
                else {
                    resolve(info)
                }
            })
        })
        if (Update.affectedRow == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.StaffUpdateError })
        }
        let userDataArray = await getUserData(staff_id)
        return response.status(200).json({ success: true, msg: languageMessage.StaffUpdated, userDataArray: userDataArray })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
// Delete staff
const deleteStaff = async (request, response) => {
    const { staff_id } = request.body;
    try {
        if (!staff_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'staff_id' })
        }
        const result = await new Promise((resolve, reject) => {
            let check = 'SELECT user_id FROM user_master WHERE user_id = ? AND user_type = 2 AND delete_flag = 0';
            connection.query(check, [staff_id], async (error, info) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(info)
                }
            })
        })
        if (result.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound })
        }
        if (result[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
        }
        let DeleteStaff = await new Promise((resolve, reject) => {
            let deleteQuery = "UPDATE user_master SET delete_flag = 1 WHERE user_id = ? AND user_type = 2";
            connection.query(deleteQuery, [staff_id], async (err, res) => {
                if (err) {
                    reject(err)
                }
                else {
                    resolve(res)
                }
            })
        });
        if (DeleteStaff.affectedRow == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.StaffDeleteError })
        }
        return response.status(200).json({ success: true, msg: languageMessage.StaffDelete })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}
const viewProfile = async (request, response) => {
    const { user_id } = request.query;
    try {
        if (!user_id) {
            return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
        }
        const userCheck = await new Promise((resolve, reject) => {
            let query = "SELECT user_id ,role_id,staff_id, active_flag, email, mobile, f_name, l_name, name, image, notification_send_status, view_home, manage_home, view_my_add, manage_property, view_property, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, manage_boat, view_boat FROM user_master WHERE user_id = ? AND delete_flag = 0";
            connection.query(query, [user_id], async (error, result) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve(result)
                }
            })
        })
        if (userCheck.length == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, user_arr: [] })
        }
        if (userCheck[0].active_flag == 0) {
            return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 })
        }
        let user_arr = [];
        user_arr.push({
            user_id: userCheck[0].user_id,
            email: userCheck[0].email,
            mobile: userCheck[0].mobile,
            f_name: userCheck[0].f_name,
            l_name: userCheck[0].l_name,
            image: userCheck[0].staff_id,
            notification_send_status: userCheck[0].notification_send_status,
            view_home: userCheck[0].view_home,
            manage_home: userCheck[0].manage_home,
            view_my_add: userCheck[0].view_my_add,
            manage_my_add: userCheck[0].manage_my_add,
            manage_property: userCheck[0].manage_property,
            view_property: userCheck[0].view_property,
            chat: userCheck[0].chat,
            view_unavailability: userCheck[0].view_unavailability,
            manage_unavailability: userCheck[0].manage_unavailability,
            view_my_wallet: userCheck[0].view_my_wallet,
            manage_boat: userCheck[0].manage_boat,
            view_boat: userCheck[0].view_boat,
            view_history: userCheck[0].view_history,
            role: userCheck[0].role_id,
            role_name: await getRoleName(userCheck[0].role_id)
        })
        return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, user_arr: user_arr.length > 0 ? user_arr[0] : "NA" })
    }
    catch (error) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
    }
}

async function getRoleName(role_id) {
    return new Promise((resolve, reject) => {
        var sqlSelect = "SELECT `role_id`, `role_english`, `role_arabic` FROM `role_master` WHERE delete_flag = 0 AND role_id = ?";
        connection.query(sqlSelect, [role_id], (error, result) => {
            if (error) {
                return reject(error.message);
            }
            return resolve(result.length > 0 ? [result[0].role_english, result[0].role_arabic] : "NA")
        })
    })
}
// edit profile
// const editProfile = async (request, response) => {
//     const { user_id, f_name, l_name, email, dob, gender } = request.body;
//     try {
//         if (!user_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
//         }
//         if (!f_name) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'f_name' });
//         }
//         if (!l_name) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'l_name' });
//         }
//         if (!email) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' });
//         }
//         // if (!mobile) {
//         //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'mobile' });
//         // }
//         if (!dob) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'dob' });
//         }
//         if (!gender) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'gender' });
//         }
//         const image = request.file ? request.file.filename : null;
//         const userCheck = await new Promise((resolve, reject) => {
//             let query = "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//             connection.query(query, [user_id], async (error, result) => {
//                 if (error) {
//                     reject(error);
//                 }
//                 else {
//                     resolve(result)
//                 }
//             })
//         })
//         if (userCheck.length == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, user_arr: [] })
//         }
//         if (userCheck[0].active_flag == 0) {
//             return response.status(200).json({ success: false,msg: languageMessage.accountdeactivated, active_status: 0  })
//         }
//         let UpdateResult = await new Promise((resolve, reject) => {
//             let updateQuery = "UPDATE user_master SET f_name = ?, l_name = ?, name = ?, email = ? , dob = ?, gender = ?, image = ? WHERE user_id = ? AND delete_flag = 0";
//             let value = [f_name, l_name, (f_name + ' ' + l_name), email, dob, gender, image, user_id]
//             connection.query(updateQuery, value, async (UpdateError, updateData) => {
//                 if (UpdateError) {
//                     reject(UpdateError)
//                 }
//                 else {
//                     resolve(updateData)
//                 }
//             })
//         });
//         if (UpdateResult.affectedRow == 0) {
//             return response.status(200).json({ success: false, msg: languageMessage.ProfileError })
//         }
//         let userDataArray = await getUserData(user_id)
//         return response.status(200).json({ success: false, msg: languageMessage.ProfileUpdated, userDataArray: userDataArray })
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '2' })
//     }
// }


module.exports = { contactUsWithAdmin, signUp, otpVerify, otpResend, forgotPassword, forgotPasswordResendOtp, forgotPasswordOtpVerify, forgotChangePassword, signIn, changeMobile, changePassword, deleteUserAccount, addStaff, getAllStaff, editStaffDetails, deleteStaff, viewProfile, editProfile }
