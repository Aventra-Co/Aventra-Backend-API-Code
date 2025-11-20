const connection = require("../Model/connection.js");
const languageMessage = require("../Controller/languageMessage");
const {
  getUserData,
  getUserDataWithoutCity,
  hashPassword,
  DeviceTokenStore_1_Signal,
} = require("../Controller/function");
const { mailer } = require("./MailerApi");
const rs = require("randomstring");
const jwt = require("jsonwebtoken");
const moment = require("moment-timezone");
let createtime = moment().tz("Asia/kolkata").format("YYYY-MM-DD HH:mm:ss");
let updatetime = moment().tz("Asia/kolkata").format("YYYY-MM-DD HH:mm:ss");
let axios = require("axios");
const crypto = require("crypto");
const key = process.env.JWT_SECRET || "Aventra";
const {
  getNotificationArrSingle,
  oneSignalNotificationSendCall,
} = require("./notification");
require("dotenv").config();
//SignUp...
// const signUp = async (request, response) => {
//     const { f_name, l_name, email, mobile, country_id, city_id, dob, user_type, password, player_id, device_type, login_type, social_id } = request.body;
//     try {
//         if (!email) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' });
//         }
//         if (!social_id) {
//             if (!password) {
//                 return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' });
//             }
//         }
//         if (!f_name) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'f_name' });
//         }
//         if (!l_name) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'l_name' });
//         }
//         if (!mobile) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'mobile' });
//         }
//         if (!country_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'country_id' });
//         }
//         if (!city_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'city_id' });
//         }
//         if (!dob) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'dob' });
//         }
//         if (!user_type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_type' });
//         }
//         if (!player_id) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'player_id' });
//         }
//         if (!device_type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'device_type' });
//         }
//         if (!login_type) {
//             return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'login_type' });
//         }
//         var otp = 123456;
//         var google_id = "";
//         var apple_id = "";
//         var facebook_id = "";
//         var logintype1 = 0;
//         if (login_type === "google") {
//             google_id = social_id;
//             logintype1 = 1;
//         } else if (login_type === "apple") {
//             apple_id = social_id;
//             logintype1 = 2;
//         } else if (login_type === "facebook") {
//             facebook_id = social_id;
//             logintype1 = 3;
//         }

//         // Mail Detail start
//         var useremail = email;
//         var fromName = f_name + " " + l_name;
//         var app_name = process.env.APP_NAME;
//         var message = "Your " + process.env.APP_NAME + " otp is : ";
//         var subject = "OTP Verification Code";
//         var title = "Sign up";
//         const app_logo = process.env.APP_LOGO;
//         // mail detail end
//         // if user exits
//         const sqlCheckUser = 'SELECT user_id,f_name,l_name, email, otp_verify, login_type FROM user_master WHERE email = ? AND delete_flag = 0';
//         connection.query(sqlCheckUser, [email], async (err, info) => {
//             if (err) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
//             }
//             if (info.length > 0) {
//                 //======================================
//                 //  for social login..
//                 if (info[0].login_type === 1 || info[0].login_type === 2) {
//                     const update = 'UPDATE user_master SET  name = ?,  dob = ?, mobile = ?, otp_verify = 1,  updatetime = ? WHERE email = ? AND delete_flag = 0';
//                     connection.query(update, [name, dob, mobile, updatetime, email], async (updateErr, updateRes) => {
//                         if (updateErr) {
//                             return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: updateErr.message });
//                         }

//                         if (updateRes.affectedRows > 0) {
//                             const userDataArray = await getUserData(info[0].user_id);
//                             DeviceTokenStore_1_Signal(info[0].user_id, device_type, player_id, (result) => { });
//                             let payload = { subject: userDataArray.email };
//                             const token = jwt.sign(payload, key);
//                             return response.status(200).json({ success: true, msg: languageMessage.loginSuccessful, token, userDataArray });
//                         }
//                     });
//                 }

//                 else if (info[0].login_type === 0) {

//                     //======================================
//                     if (info[0].otp_verify == 1) {
//                         return response.status(200).json({ success: false, msg: languageMessage.emailAlreadyExists })
//                     }
//                     // var sql = "UPDATE user_master SET otp=?, updatetime = ? WHERE email = ? AND delete_flag = 0";
//                     var sql = `UPDATE user_master
// SET
//     password = ?,
//     f_name = ?,
//     l_name = ?,
//     mobile = ?,
//     name = ?,
//     user_type = ?,
//     otp = ?,
//     country_id = ?,
//     city_id = ?,
//     dob = ?,
//     login_type = ?,
//     login_type_first = ?,
//     google_id = ?,
//     apple_id = ?,
//     facebook_id = ?,
//     createtime = ?,
//     updatetime = ?,
//     otp_verify = 1
// WHERE
//     email = ?
//     AND delete_flag = 0;
// `

//                     connection.query(sql, [
//                         password,
//                         f_name,
//                         l_name,
//                         mobile,
//                         name,
//                         user_type,
//                         otp,
//                         country_id,
//                         city_id,
//                         dob,
//                         login_type,
//                         login_type_first,
//                         google_id,
//                         apple_id,
//                         facebook_id,
//                         createtime,
//                         updatetime,
//                         email // used in WHERE clause
//                     ]
//                         , async (error, queryResult) => {
//                             if (error) {
//                                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '1' });
//                             }
//                             if (queryResult.affectedRow === 0) {
//                                 return response.status(200).json({ success: false, msg: languageMessage.signupError });
//                             }
//                             else {
//                                 const userDataArray = await getUserData(info[0].user_id);
//                                 DeviceTokenStore_1_Signal(info[0].user_id, device_type, player_id, (result) => {
//                                 });
//                                 let payload = { subject: userDataArray.email };
//                                 const token = jwt.sign(payload, key);
//                                 await mailer(useremail, fromName, app_name, message, subject, title, app_logo, otp).then(async (data) => {
//                                     if (data.status === "yes") {
//                                         return response.status(200).json({ success: true, msg: languageMessage.otpsend, userDataArray: userDataArray, token: token });
//                                     }
//                                 });
//                             }
//                         });
//                 }
//             }
//             else {
//                 //New User register
//                 var otp_verify = 0;
//                 if (login_type != "app") {
//                     otp_verify = 1;
//                 }
//                 const hashedPassword = await hashPassword(password);
//                 const sqlInsert = "INSERT INTO user_master(email, password, f_name, l_name, mobile, name, user_type, otp,country_id , city_id, dob,login_type, login_type_first, google_id, apple_id,facebook_id, createtime, updatetime) VALUES(?, ?,?,?, ?, ?, ?, ?, ?, ?,?, ?,?,?, ? ,?,?,?)";
//                 connection.query(sqlInsert, [email, hashedPassword, f_name, l_name, mobile, (f_name + ' ' + l_name), user_type, otp, country_id, city_id, dob, logintype1, logintype1, google_id, apple_id, facebook_id, createtime, updatetime], async (err, result) => {
//                     if (err) {
//                         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message, key: '3' });
//                     }
//                     const userDataArray = await getUserData(result.insertId);
//                     DeviceTokenStore_1_Signal(userDataArray.user_id, device_type, player_id, (result1) => {
//                     });
//                     let payload = { subject: userDataArray.email };
//                     const token = jwt.sign(payload, key);
//                     await mailer(useremail, fromName, app_name, message, subject, title, app_logo, otp).then(async (data) => {
//                         if (data.status === "yes") {
//                             return response.status(200).json({ success: true, msg: languageMessage.otpsend, userDataArray: userDataArray, token: token });
//                         }
//                     });
//                 });
//             }
//         });
//     }
//     catch (error) {
//         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: error.message, key: '5' });
//     }
// };



const validateAppleId = async (request, response) => {
  try {
    const { apple_id } = request.query;
    if (!apple_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "apple"
      })
    }

    const checkSQL = "SELECT user_id , name , email  FROM user_master WHERE  apple_id = ? AND delete_flag = 0 ";
    connection.query(checkSQL, [apple_id], (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          key: '1'
        })
      }
      if (res.length === 0) {
        return response.status(200).json({
          success: false,
          msg: ['user not found for these apple_id'],
          key: 'userNotFound'
        })
      }

      return response.status(200).json({
        success: true,
        msg: ['User Data Found'],
        user_arr: res[0]
      })
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      key: 'catch',
      error: error.message
    })

  }
}

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}


const signUp = async (request, response) => {
  const {
    f_name,
    l_name,
    email,
    mobile,
    country_id,
    city_id,
    dob,
    user_type,
    password,
    player_id,
    device_type,
    login_type,
    social_id,
  } = request.body;
  try {
    if (!email) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "email",
      });
    }
    // if (!social_id) {
    //     if (!password) {
    //         return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'password' });
    //     }
    // }
    if (!f_name) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "f_name",
      });
    }
    // if (!l_name) {
    //   return response.status(200).json({
    //     success: false,
    //     msg: languageMessage.msg_empty_param,
    //     key: "l_name",
    //   });
    // }
    // if (!mobile) {
    //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'mobile' });
    // }
    // if (!country_id) {
    //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'country_id' });
    // }
    // if (!city_id) {
    //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'city_id' });
    // }
    // if (!dob) {
    //     return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'dob' });
    // }
    if (!user_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_type",
      });
    }
    if (!player_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "player_id",
      });
    }
    if (!device_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "device_type",
      });
    }
    if (!login_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "login_type",
      });
    }

    // var otp = 123456;
    let otp = generateOTP()
    const name = `${f_name} ${l_name}`;
    const createtime = new Date();
    const updatetime = new Date();

    var google_id = "";
    var apple_id = "";
    var facebook_id = "";
    var logintype1 = 0;

    if (login_type === "google") {
      google_id = social_id;
      logintype1 = 1;
    } else if (login_type === "apple") {
      apple_id = social_id;
      logintype1 = 2;
    } else if (login_type === "facebook") {
      facebook_id = social_id;
      logintype1 = 3;
    }

    // Mail Detail
    var useremail = email;
    var fromName = name;
    var app_name = process.env.APP_NAME;
    var message = "Your " + app_name + " otp is : ";
    var subject = "OTP Verification Code";
    var title = "Sign up";
    const app_logo = process.env.APP_LOGO;

    // Check if user exists
    const sqlCheckUser =
      "SELECT user_id,f_name,l_name, email, otp_verify, login_type FROM user_master WHERE email = ? AND delete_flag = 0";
    connection.query(sqlCheckUser, [email], async (err, info) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      if (info.length > 0) {
        // If social login
        if (info[0].login_type === 1 || info[0].login_type === 2) {
          const update =
            "UPDATE user_master SET f_name = ?, l_name = ?, name = ?, dob = ?, mobile = ?, otp_verify = 1, updatetime = ? WHERE email = ? AND delete_flag = 0";
          connection.query(
            update,
            [f_name, l_name, name, dob, mobile, updatetime, email],
            async (updateErr, updateRes) => {
              if (updateErr) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                  error: updateErr.message,
                });
              }

              const userDataArray = await getUserData(info[0].user_id);
              DeviceTokenStore_1_Signal(
                info[0].user_id,
                device_type,
                player_id,
                () => { }
              );
              let payload = { subject: userDataArray.email };
              const token = jwt.sign(payload, key);
              return response.status(200).json({
                success: true,
                msg: languageMessage.loginSuccessful,
                token,
                userDataArray,
              });
            }
          );
        } else if (info[0].login_type === 0) {
          if (info[0].otp_verify == 1) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.emailAlreadyExists,
            });
          }

          // Update incomplete user
          var sqlUpdate = `UPDATE user_master 
                        SET 
                            password = ?, 
                            f_name = ?, 
                            l_name = ?, 
                            mobile = ?, 
                            name = ?, 
                            user_type = ?, 
                            otp = ?, 
                            country_id = ?, 
                            city_id = ?, 
                            dob = ?, 
                            login_type = ?, 
                            login_type_first = ?, 
                            google_id = ?, 
                            apple_id = ?, 
                            facebook_id = ?, 
                            createtime = ?, 
                            updatetime = ?
                        WHERE 
                            email = ? AND delete_flag = 0`;

          connection.query(
            sqlUpdate,
            [
              password,
              f_name,
              l_name,
              mobile,
              name,
              user_type,
              otp,
              country_id,
              city_id,
              dob,
              logintype1,
              logintype1,
              google_id,
              apple_id,
              facebook_id,
              createtime,
              updatetime,
              email,
            ],
            async (error, queryResult) => {
              if (error) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                  error: error.message,
                  key: "1",
                });
              }

              const userDataArray = await getUserData(info[0].user_id);
              DeviceTokenStore_1_Signal(
                info[0].user_id,
                device_type,
                player_id,
                () => { }
              );
              let payload = { subject: userDataArray.email };
              const token = jwt.sign(payload, key);

              await mailer(
                useremail,
                fromName,
                app_name,
                message,
                subject,
                title,
                app_logo,
                otp
              )
                .then((data) => {
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.otpsend,
                    userDataArray,
                    token,
                  });
                })
                .catch(() => {
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.otpsend,
                    userDataArray,
                    token,
                  });
                });
            }
          );
        }
      } else {
        // New User Register
        // var otp_verify = login_type != "app" ? 1 : 0;
        const hashedPassword = await hashPassword(password);

        const sqlInsert = `INSERT INTO user_master(
                    email, password, f_name, l_name, mobile, name, user_type, otp,
                    country_id, city_id, dob, login_type, login_type_first,
                    google_id, apple_id, facebook_id, createtime, updatetime
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        connection.query(
          sqlInsert,
          [
            email,
            hashedPassword,
            f_name,
            l_name,
            mobile,
            name,
            user_type,
            otp,
            country_id,
            city_id,
            dob,
            logintype1,
            logintype1,
            google_id,
            apple_id,
            facebook_id,
            createtime,
            updatetime,
          ],
          async (err, result) => {
            if (err) {
              return response.status(200).json({
                success: false,
                msg: languageMessage.internalServerError,
                error: err.message,
                key: "3",
              });
            }

            const userDataArray = await getUserData(result.insertId);
            DeviceTokenStore_1_Signal(
              userDataArray.user_id,
              device_type,
              player_id,
              () => { }
            );
            let payload = { subject: userDataArray.email };
            const token = jwt.sign(payload, key);

            await mailer(
              useremail,
              fromName,
              app_name,
              message,
              subject,
              title,
              app_logo,
              otp
            )
              .then((data) => {
                return response.status(200).json({
                  success: true,
                  msg: languageMessage.otpsend,
                  userDataArray,
                  token,
                });
              })
              .catch(() => {
                return response.status(200).json({
                  success: true,
                  msg: languageMessage.otpsend,
                  userDataArray,
                  token,
                });
              });
          }
        );
      }
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "5",
    });
  }
};

//OTP verify...
const otpVerify = async (request, response) => {
  const { user_id, otp } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!otp) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "otp",
      });
    }
    const sqlCheckUser =
      "SELECT  user_id , active_flag FROM user_master WHERE user_id =? AND delete_flag =0";
    connection.query(sqlCheckUser, [user_id], async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (result[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      const checksql =
        "SELECT otp FROM user_master WHERE user_id =? AND otp = ?";
      connection.query(checksql, [user_id, otp], (error, data) => {
        if (error) {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.internalServerError });
        }
        if (data.length > 0) {
          const updateSql =
            "UPDATE user_master SET otp_verify = 1,profile_complete = 1  ,updatetime = ?, signup_step = 2 WHERE user_id = ?";
          connection.query(
            updateSql,
            [updatetime, user_id],
            async (error, result) => {
              if (error) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                });
              }
              if (result.affectedRows > 0) {
                const userDataArray = await getUserData(user_id);
                if (userDataArray.length === 0) {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.msgUserNotFound,
                  });
                }
                // send notification start
                const user_id_notification = 1;
                const other_user_id_notification = user_id;
                const action = "signup";
                const action_id = user_id;
                const title = "Sign up";
                const title1 = "اشتراك";
                const messages = "You are in! welcome to Aventra App";
                const messages1 = "أنت هنا! مرحبًا بك في تطبيق Aventra";
                const action_data = {
                  user_id: user_id_notification,
                  other_user_id: other_user_id_notification,
                  action_id: action_id,
                  action: action,
                };
                getNotificationArrSingle(
                  user_id_notification,
                  other_user_id_notification,
                  action,
                  action_id,
                  title,
                  title1,
                  title,
                  title,
                  title,
                  messages,
                  messages,
                  messages1,
                  messages,
                  messages,
                  action_data,
                  async (notification_arr_check) => {
                    let notification_arr_check_new = [notification_arr_check];
                    if (
                      notification_arr_check_new &&
                      notification_arr_check_new.length !== 0
                    ) {
                      const notiSendStatus =
                        await oneSignalNotificationSendCall(
                          notification_arr_check_new
                        );
                      return response.status(200).json({
                        success: true,
                        msg: languageMessage.otpverifysuccess,
                        userDataArray,
                      });
                    } else {
                      return response.status(200).json({
                        success: true,
                        msg: languageMessage.otpverifysuccess,
                        userDataArray,
                      });
                    }
                  }
                );
                // send notification end
              }
            }
          );
        } else {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.wrongotp });
        }
      });
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      nsg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
//Otp Resend....
const otpResend = async (request, response) => {
  const { user_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    var otp = 123456;
    const sqlCheckUser =
      "SELECT user_id , f_name,l_name, email FROM user_master WHERE user_id = ?  AND delete_flag = 0";
    const value = [user_id];
    connection.query(sqlCheckUser, value, async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      var name =
        result.length > 0 ? result[0].f_name + " " + result[0].l_name : "NA";
      var email = result.length > 0 ? result[0].email : "NA";
      var sqlUpdate =
        "UPDATE user_master set otp = ? , updatetime = ? WHERE user_id = ? AND delete_flag = 0";
      connection.query(
        sqlUpdate,
        [otp, updatetime, user_id],
        async (err, queryResult) => {
          if (err) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              active_status: 0,
            });
          }
          if (queryResult.affectedRows > 0) {
            const userDataArray = await getUserData(result[0].user_id);
            if (userDataArray.length === 0) {
              return response
                .status(200)
                .json({ success: false, msg: languageMessage.msgUserNotFound });
            }
            // otp send start
            var useremail = email;
            var fromName = name;
            var app_name = process.env.APP_NAME;
            var message = "Your " + process.env.APP_NAME + " otp is : ";
            var subject = "OTP Verification Code";
            var title = "Resent otp";
            const app_logo = process.env.APP_LOGO;
            await mailer(
              useremail,
              fromName,
              app_name,
              message,
              subject,
              title,
              app_logo,
              otp
            ).then(async (data) => {
              if (data.status === "yes") {
                return response.status(200).json({
                  success: true,
                  msg: languageMessage.otpResendSuccess,
                  userDataArray,
                });
              }
            });
            // otp send end
          }
        }
      );
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
//Forgot Password And Send otp
const forgotPassword = async (request, response) => {
  const { email } = request.body;
  var otp = 123456;
  try {
    if (!email) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "email",
      });
    }
    const sqlCheck =
      "SELECT user_id, active_flag, f_name,l_name, mobile, email FROM  user_master WHERE email =? AND  delete_flag = 0";
    connection.query(sqlCheck, [email], async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (result[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      if (result.length > 0) {
        var user_id = result[0].user_id;
        var mobile = result[0].mobile;
        var name = result[0].f_name + " " + result[0].l_name;
        let user_type = 2;
        var sqlInsert =
          "INSERT INTO forgot_password_master (user_id, otp, email,mobile,  user_type,createtime, updatetime) VALUES (?, ?,?, ?,?,?, ?)";
        connection.query(
          sqlInsert,
          [user_id, otp, email, mobile, user_type, createtime, updatetime],
          async (error, data) => {
            if (error) {
              return response.status(200).json({
                success: false,
                msg: languageMessage.internalServerError,
                error: error.message,
              });
            }
            if (data.affectedRows > 0) {
              const userDataArray = await getUserData(user_id);
              if (userDataArray.length === 0) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.msgUserNotFound,
                });
              }
              // otp send start
              var useremail = email;
              var fromName = name;
              var app_name = process.env.APP_NAME;
              var message =
                "Your " + process.env.APP_NAME + " forgot password otp is :";
              var subject = "Forgot Password";
              var title = "Forgot Password";
              const app_logo = process.env.APP_LOGO;
              await mailer(
                useremail,
                fromName,
                app_name,
                message,
                subject,
                title,
                app_logo,
                otp
              ).then(async (data) => {
                if (data.status === "yes") {
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.otpsend,
                    userDataArray: userDataArray,
                  });
                }
              });
            }
          }
        );
      }
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
//Forgot Password Resend Otp ...
const forgotPasswordResendOtp = async (request, response) => {
  const { user_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    var otp = 123456;
    const sqlCheck =
      "SELECT user_id, email,mobile, f_name,l_name, active_flag FROM user_master WHERE user_id =? AND delete_flag  = 0";
    connection.query(sqlCheck, [user_id], async (error, userResult) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          err: error.message,
        });
      }
      if (userResult.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (userResult[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      var sqlUpdate =
        "UPDATE  forgot_password_master set otp = ? ,updatetime = ? WHERE user_id =? AND delete_flag =0";
      connection.query(
        sqlUpdate,
        [otp, updatetime, user_id],
        async (error, result) => {
          if (error) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: error.message,
            });
          } else {
            let fetchUserId =
              "SELECT user_id from user_master WHERE user_id = ?";
            connection.query(fetchUserId, [user_id], async (err1, res1) => {
              if (err1) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                });
              }
              const userDataArray = await getUserData(user_id);
              if (userDataArray.length === 0) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.msgDataNotFound,
                });
              }
              var fromName = userResult[0].f_name + " " + userResult[0].l_name;
              var email = userResult[0].email;
              var app_name = process.env.APP_NAME;
              var message =
                "Your " +
                process.env.APP_NAME +
                " forgot password resend otp is :";
              var subject = "Resent Forgot Password";
              var title = "Resent Forgot Password";
              const app_logo = process.env.APP_LOGO;
              await mailer(
                email,
                fromName,
                app_name,
                message,
                subject,
                title,
                app_logo,
                otp
              ).then(async (data) => {
                if (data.status === "yes") {
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.otpsend,
                    userDataArray: userDataArray,
                  });
                }
              });
            });
          }
        }
      );
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
//Forgot Password otp verify....
const forgotPasswordOtpVerify = async (request, response) => {
  const { user_id, otp } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!otp) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "otp",
      });
    }
    const sqlCheck =
      "SELECT user_id , active_flag FROM  user_master WHERE user_id =? AND delete_flag = 0";
    connection.query(sqlCheck, [user_id], async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (result[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      var checkOtp =
        "SELECT otp FROM forgot_password_master WHERE user_id = ? AND otp =?";
      connection.query(checkOtp, [user_id, otp], async (err, data) => {
        if (err) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err.message,
          });
        }
        if (data.length > 0) {
          let otp_verified = 1;
          const updateSql =
            "UPDATE  forgot_password_master SET otp_verified = ?, updatetime = ? WHERE user_id =?";
          connection.query(
            updateSql,
            [otp_verified, updatetime, user_id],
            async (error, info) => {
              if (error) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                  error: error.message,
                });
              } else {
                let updateUser =
                  "UPDATE user_master SET otp = ?, otp_verify = 1 , profile_complete = 1 , signup_step = 2";
                connection.query(updateUser, [otp], async (err, res) => {
                  if (err) {
                    return response.status(200).json({
                      success: false,
                      msg: languageMessage.internalServerError,
                    });
                  }
                  const userDataArray = await getUserData(user_id);
                  if (userDataArray.length === 0) {
                    return response.status(200).json({
                      success: false,
                      msg: languageMessage.msgDataNotFound,
                    });
                  }
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.otpverifysuccess,
                    userDataArray,
                  });
                });
              }
            }
          );
        } else {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.wrongotpsend });
        }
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
//Change Password....
const ForgotchangePassword = async (request, response) => {
  const { user_id, new_password } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!new_password) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "new_password",
      });
    }
    const sqlCheck =
      "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(sqlCheck, [user_id], async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (result[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      const hashedPassword = await hashPassword(new_password);
      const changePasswordQuery =
        "UPDATE user_master SET password = ? WHERE user_id = ?";
      connection.query(
        changePasswordQuery,
        [hashedPassword, user_id],
        (error, res) => {
          if (error) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: error.message,
            });
          }
          if (res.affectedRows === 0) {
            return response
              .status(200)
              .json({ success: false, msg: languageMessage.msgDataNotFound });
          }
          return response.status(200).json({
            success: true,
            msg: languageMessage.NewPasswordCreatedSuccessfully,
          });
        }
      );
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
//Sign In....
const signIn = async (request, response) => {
  const { email, password, device_type, player_id } = request.body;
  try {
    if (!email) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "email",
      });
    }
    if (!password) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "password",
      });
    }
    if (!device_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "device_type",
      });
    }
    if (!player_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "player_id",
      });
    }
    const sqlCheck =
      "SELECT user_id , otp_verify, mobile , password, active_flag FROM user_master WHERE email = ? AND delete_flag =0";
    connection.query(sqlCheck, [email], async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.userNotRegisterHere });
      }
      if (result[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      if (result[0].otp_verify == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.otpnotverified,
          otp_verify: 0,
        });
      }
      if (result.length > 0) {
        const hashedPassword = await hashPassword(password);
        var user_id = result[0].user_id;
        const query1 =
          "SELECT user_id , password FROM user_master WHERE  email =? AND delete_flag = 0";
        connection.query(query1, [email], async (err, data) => {
          if (err) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err.message,
            });
          }
          if (data.length === 0) {
            return response
              .status(200)
              .json({ success: false, msg: languageMessage.msgDataNotFound });
          }
          if (data.length > 0) {
            if (hashedPassword != data[0].password) {
              return response
                .status(200)
                .json({ success: false, msg: languageMessage.InvalidPassword });
            }
          }
          user_id = data[0].user_id;
          DeviceTokenStore_1_Signal(
            user_id,
            device_type,
            player_id,
            (result) => { }
          );
          const userDataArray = await getUserData(user_id);
          let payload = { subject: userDataArray.email };
          let key = "123456";
          const token = jwt.sign(payload, key);
          if (userDataArray.length === 0) {
            return response
              .status(200)
              .json({ success: false, msg: languageMessage.msgDataNotFound });
          }
          return response.status(200).json({
            success: true,
            msg: languageMessage.loginSuccessful,
            token: token,
            userDataArray,
          });
        });
      }
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
//Change Password
const changePassword = async (request, response) => {
  const { user_id, current_password, new_password } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!current_password) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "current_password",
      });
    }
    if (!new_password) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "new_password",
      });
    }
    var sqlCheck =
      "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND user_type = 1 AND delete_flag = 0";
    connection.query(sqlCheck, [user_id], async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (result[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      if (current_password == new_password) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.notSamePassword });
      }
      var sqlForget = "SELECT password FROM user_master WHERE user_id = ?";
      connection.query(sqlForget, [user_id], async (err, data) => {
        if (err) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err.message,
          });
        }
        if (data.length === 0) {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.msgDataNotFound });
        }
        var user_password = data[0].password;
        const current_password_set = await hashPassword(current_password);
        if (user_password == current_password_set) {
          const new_pass = await hashPassword(new_password);
          var updateSql =
            "UPDATE user_master SET password=?, updatetime = ? WHERE user_id = ? AND delete_flag = 0";
          connection.query(
            updateSql,
            [new_pass, updatetime, user_id],
            async (err, queryResult) => {
              if (err) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                });
              }
              if (queryResult.affectedRows > 0) {
                const userDataArray = await getUserData(user_id);
                if (userDataArray.length == 0) {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.msgDataNotFound,
                  });
                }
                return response.status(200).json({
                  success: true,
                  msg: languageMessage.forgotNewpasswordUpdate,
                  userDataArray: userDataArray,
                });
              }
            }
          );
        } else {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.currentNotCorrect });
        }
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
//Delete Account
const deleteUserAccount = async (request, response) => {
  const { user_id, reason } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!reason) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "reason",
      });
    }
    let checkUser =
      "SELECT user_id , active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0";
    connection.query(checkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (res.length === 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (res[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      let DeleteUserAccount =
        "UPDATE user_master SET delete_reason = ? , delete_flag = 1, updatetime = ? WHERE user_id = ?";
      connection.query(
        DeleteUserAccount,
        [reason, updatetime, user_id],
        async (error, result) => {
          if (error) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: error.message,
            });
          }
          if (result.affectedRows === 0) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.FailedDeletingAccount,
            });
          }
          return response
            .status(200)
            .json({ success: true, msg: languageMessage.AccoundDeleted });
        }
      );
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
};
// edit profile
const editProfile = async (request, response) => {
  const { user_id, f_name, l_name, country_id, city_id, email, dob, mobile } =
    request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!f_name) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "f_name",
      });
    }
    if (!l_name) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "l_name",
      });
    }
    if (!email) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "email",
      });
    }
    if (!country_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "country_id",
      });
    }
    if (!city_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "city_id",
      });
    }
    if (!dob) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "dob",
      });
    }
    if (!mobile) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "mobile",
      });
    }
    const image = request.file ? request.file.filename : null;
    const userCheck = await new Promise((resolve, reject) => {
      let query =
        "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
      connection.query(query, [user_id], async (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (userCheck.length == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        user_arr: [],
      });
    }
    if (userCheck[0].active_flag == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    let UpdateResult = await new Promise((resolve, reject) => {
      let updateQuery =
        "UPDATE user_master SET mobile = ?, f_name = ?, l_name = ?, name = ?, email = ? , dob = ?, country_id = ?, city_id = ?,image = ? WHERE user_id = ? AND delete_flag = 0";
      let value = [
        mobile,
        f_name,
        l_name,
        f_name + " " + l_name,
        email,
        dob,
        country_id,
        city_id,
        image,
        user_id,
      ];
      connection.query(updateQuery, value, async (UpdateError, updateData) => {
        if (UpdateError) {
          reject(UpdateError);
        } else {
          resolve(updateData);
        }
      });
    });
    if (UpdateResult.affectedRow == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.ProfileError });
    }
    let userDataArray = await getUserData(user_id);
    return response.status(200).json({
      success: true,
      msg: languageMessage.ProfileUpdated,
      userDataArray: userDataArray,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
};

const util = require("util");
const { Script } = require("vm");
const { resolve } = require("path");
const queryAsync = util.promisify(connection.query).bind(connection);

// const socialLogin = async (request, response) => {
//   const { social_type, social_id, social_email, device_type, player_id } =
//     request.body;

//   try {
//     if (
//       !social_type ||
//       !social_id ||
//       !social_email ||
//       !device_type ||
//       !player_id
//     ) {
//       return response
//         .status(200)
//         .json({ success: false, msg: languageMessage.allFieldsRequired });
//     }

//     const socialTypeArr = ["app", "google", "apple"];
//     const index = socialTypeArr.indexOf(social_type);

//     if (index === -1) {
//       return response
//         .status(200)
//         .json({ success: false, msg: "Invalid social login type" });
//     }

//     // Step 1: Check for existing user by social ID
//     const existingUser = await queryAsync(
//       "SELECT user_id FROM user_master WHERE delete_flag = 0 AND (google_id = ? OR apple_id = ?)",
//       [social_id, social_id]
//     );

//     let user_id;
//     let userExist = false;
//     let otp_verify = 0;

//     if (existingUser.length > 0) {
//       user_id = existingUser[0].user_id;
//     } else {
//       // Step 2: Check if email exists
//       const emailUser = await queryAsync(
//         "SELECT user_id, active_flag FROM user_master WHERE delete_flag = 0 AND email = ?",
//         [social_email]
//       );

//       if (emailUser.length > 0) {
//         user_id = emailUser[0].user_id;

//         if (emailUser[0].active_flag === 0) {
//           return response.status(200).json({
//             success: false,
//             msg: languageMessage.accountdeactivated,
//             active_flag: 0,
//           });
//         }
//       } else {
//         // Step 3: Insert new user
//         const result = await queryAsync(
//           `INSERT INTO user_master (email, otp_verify, profile_complete, login_type, login_type_first, ${
//             social_type === "google" ? "google_id" : "apple_id"
//           }, user_type, createtime) 
//                     VALUES (?,1,1, ?, ?, ?, 1, now())`,
//           [social_email, index, index, social_id]
//         );
//         user_id = result.insertId;
//       }
//     }

//     // Step 4: Check otp_verify status
//     const profileCheck = await queryAsync(
//       "SELECT otp_verify FROM user_master WHERE user_id = ? AND delete_flag = 0",
//       [user_id]
//     );

//     if (profileCheck.length > 0) {
//       otp_verify = profileCheck[0].otp_verify;
//       userExist = otp_verify === 1;
//     }

//     // Step 5: Update social details
//     await updateSocialDetails(user_id, social_type, social_id);

//     // Step 6: Store device token
//     await DeviceTokenStore_1_Signal(user_id, device_type, player_id);

//     // Step 7: Get user data
//     const userDataArray = await getUserData(user_id);
//     // return response.status(200).json({ success: false, msg: languageMessage.internalServerError, key: 'ttesttt' });
//     let payload = { subject: userDataArray.email };
//     const token = jwt.sign(payload, key);

//     // Step 8: Final response
//     return response.status(200).json({
//       success: true,
//       msg: languageMessage.loginsuccessfully,
//       user_exist: userExist ? "yes" : "no",
//       token,
//       userDataArray,
//     });
//   } catch (error) {
//     console.error("Error during social login:", error);
//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//     });
//   }
// };

// // Helper: Update social login details
// async function updateSocialDetails(user_id, social_type, social_id) {
//   const socialTypeArr = ["app", "google", "apple"];
//   const index = socialTypeArr.indexOf(social_type);

//   if (index === -1) {
//     throw new Error("Invalid social type");
//   }

//   const query =
//     social_type === "google"
//       ? "UPDATE user_master SET login_type=?, google_id=?, updatetime = now() WHERE user_id=?"
//       : "UPDATE user_master SET login_type=?, apple_id=?, updatetime = now() WHERE user_id=?";

//   const params = [index, social_id, user_id];

//   const results = await queryAsync(query, params);

//   if (results.affectedRows <= 0) {
//     throw new Error("Failed to update social details");
//   }

//   return "yes";
// }

const socialLogin = async (request, response) => {
  const { social_type, social_id, social_email, device_type, player_id } =
    request.body;

  try {
    if (
      !social_type ||
      !social_id ||
      !social_email ||
      !device_type ||
      !player_id
    ) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.allFieldsRequired });
    }

    const socialTypeArr = ["app", "google", "apple"];
    const index = socialTypeArr.indexOf(social_type);

    if (index === -1) {
      return response
        .status(200)
        .json({ success: false, msg: "Invalid social login type" });
    }

    // Step 1: Check for existing user by social ID (Fixed: Check specific column based on social_type)
    let existingUserQuery;
    let existingUserParams;

    if (social_type === "google") {
      existingUserQuery = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND google_id = ?";
      existingUserParams = [social_id];
    } else if (social_type === "apple") {
      existingUserQuery = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND apple_id = ?";
      existingUserParams = [social_id];
    } else {
      // For "app" type, you might want to handle differently
      existingUserQuery = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND (google_id = ? OR apple_id = ?)";
      existingUserParams = [social_id, social_id];
    }

    const existingUser = await queryAsync(existingUserQuery, existingUserParams);

    let user_id;
    let userExist = false;
    let otp_verify = 0;

    if (existingUser.length > 0) {
      user_id = existingUser[0].user_id;
      console.log(`Found existing user by social ID: ${user_id}`);
    } else {
      // Step 2: Check if email exists
      const emailUser = await queryAsync(
        "SELECT user_id, active_flag FROM user_master WHERE delete_flag = 0 AND email = ?",
        [social_email]
      );

      if (emailUser.length > 0) {
        user_id = emailUser[0].user_id;
        console.log(`Found existing user by email: ${user_id}`);

        if (emailUser[0].active_flag === 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.accountdeactivated,
            active_flag: 0,
          });
        }
      } else {
        // Step 3: Insert new user
        console.log(`Creating new user for ${social_type} login`);

        const insertQuery = `INSERT INTO user_master (email, profile_complete, login_type, login_type_first, ${social_type === "google" ? "google_id" : social_type === "apple" ? "apple_id" : "google_id"
          }, user_type, createtime) VALUES (?,?, ?, ?, ?, 1, now())`;

        const result = await queryAsync(insertQuery, [social_email, 1, index, index, social_id]);
        user_id = result.insertId;
        console.log(`New user created with ID: ${user_id}`);
      }
    }

    // Step 4: Check otp_verify status
    const profileCheck = await queryAsync(
      "SELECT otp_verify, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0",
      [user_id]
    );

    if (profileCheck.length > 0) {
      // Check if account is active
      if (profileCheck[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_flag: 0,
        });
      }

      otp_verify = profileCheck[0].otp_verify;
      userExist = otp_verify === 1;
      // console.log(`User verification status - otp_verify: ${otp_verify}, userExist: ${userExist}`);
    } else {
      console.error(`No user found with ID: ${user_id}`);
      return response.status(200).json({
        success: false,
        msg: "User not found after creation/lookup",
      });
    }

    // Step 5: Update social details (with better error handling)
    try {
      await updateSocialDetails(user_id, social_type, social_id);
      console.log(`Social details updated for user: ${user_id}`);
    } catch (updateError) {
      console.error("Error updating social details:", updateError);
      // Don't fail the entire login for this
    }

    // Step 6: Store device token (with error handling)
    try {
      await DeviceTokenStore_1_Signal(user_id, device_type, player_id);
      console.log(`Device token stored for user: ${user_id}`);
    } catch (deviceError) {
      console.error("Error storing device token:", deviceError);
      // Don't fail the entire login for this
    }


    // Step 7: Get user data (with validation)
    const userDataArray = await getUserDataWithoutCity(user_id);


    if (!userDataArray) {
      console.error(`Failed to get user data for user: ${user_id}`);
      return response.status(200).json({
        success: false,
        msg: "Failed to retrieve user data",
      });
    }

    // Ensure we have email for JWT payload
    const userEmail = userDataArray.email || social_email;
    let payload = { subject: userEmail };

    // Check if jwt and key are defined
    if (typeof jwt === 'undefined' || typeof key === 'undefined') {
      console.error("JWT or key is undefined");
      return response.status(200).json({
        success: false,
        msg: "Authentication configuration error",
      });
    }

    const token = jwt.sign(payload, key);

    console.log(`Login successful for user: ${user_id}, social_type: ${social_type}`);

    // Step 8: Final response
    return response.status(200).json({
      success: true,
      msg: languageMessage.loginsuccessfully,
      user_exist: userExist ? "yes" : "no",
      token,
      userDataArray,
    });
  } catch (error) {
    console.error("Error during social login:", error);
    console.error("Stack trace:", error.stack);
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};

// Helper: Update social login details (Fixed)
async function updateSocialDetails(user_id, social_type, social_id) {
  const socialTypeArr = ["app", "google", "apple"];
  const index = socialTypeArr.indexOf(social_type);

  if (index === -1) {
    throw new Error("Invalid social type");
  }

  let query;
  let params;

  if (social_type === "google") {
    query = "UPDATE user_master SET login_type=?, google_id=?, updatetime = now() WHERE user_id=?";
    params = [index, social_id, user_id];
  } else if (social_type === "apple") {
    query = "UPDATE user_master SET login_type=?, apple_id=?, updatetime = now() WHERE user_id=?";
    params = [index, social_id, user_id];
  } else {
    // Handle "app" type if needed
    query = "UPDATE user_master SET login_type=?, updatetime = now() WHERE user_id=?";
    params = [index, user_id];
  }

  const results = await queryAsync(query, params);

  if (results.affectedRows <= 0) {
    throw new Error(`Failed to update social details for user: ${user_id}`);
  }

  return "yes";
}

module.exports = {
  signUp,
  otpVerify,
  otpResend,
  forgotPassword,
  forgotPasswordResendOtp,
  forgotPasswordOtpVerify,
  ForgotchangePassword,
  signIn,
  changePassword,
  deleteUserAccount,
  editProfile,
  socialLogin,
  validateAppleId
};
