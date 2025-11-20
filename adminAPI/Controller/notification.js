const axios = require("axios");
const moment = require("moment");
const connection = require("../connection/db");
const languageMessages = require("./languageMessages");
require("dotenv").config();
const BASE_URL = "https://myboatonline.com/app/server/uploads"


function getNotificationArrSingle(image, user_id, other_user_id, action, action_id, title, title_2, title_3, title_4, title_5, message, message_2, message_3, message_4, message_5, action_data, callback) {
  const notification_arr = {};
  const action_json = JSON.stringify(action_data);

  InsertNotification(image, user_id, other_user_id, action, action_id, action_json, title, title_2, title_3, title_4, title_5, message, message_2, message_3, message_4, message_5,
    (insert_status) => {
      if (insert_status === "yes") {
        getNotificationStatus(other_user_id, async (notification_status) => {
          if (notification_status === "yes") {
            await getUserPlayerId(other_user_id, async (player_id) => {
              if (player_id !== "no") {
                notification_arr.player_id = player_id;
                notification_arr.title = title;
                notification_arr.message = message;
                notification_arr.action_json = action_data;
                notification_arr.image = image ? `${BASE_URL}/${image}` : null;
                // await oneSignalNotificationSend(
                //   title,
                //   message,
                //   action_json,
                //   [player_id],
                //   notification_arr.image // Pass image URL
                // );
                callback(notification_arr);
              }
              else {
                callback({ other_user_id, player_id, key: "" });
              }
            });
          } else {
            callback(notification_arr);
          }
        });
      } else {
        callback(notification_arr);
      }
    });
}





function getNotificationArrSingleOwner(image, user_id, other_user_id, action, action_id, title, title_2, title_3, title_4, title_5, message, message_2, message_3, message_4, message_5, action_data, callback) {
  const notification_arr = {};
  const action_json = JSON.stringify(action_data);

  InsertNotification(image, user_id, other_user_id, action, action_id, action_json, title, title_2, title_3, title_4, title_5, message, message_2, message_3, message_4, message_5,
    (insert_status) => {
      if (insert_status === "yes") {
        getNotificationStatus(other_user_id, async (notification_status) => {
          if (notification_status === "yes") {
            await getUserPlayerId(other_user_id, async (player_id) => {
              if (player_id !== "no") {
                notification_arr.player_id = player_id;
                notification_arr.title = title;
                notification_arr.message = message;
                notification_arr.action_json = action_data;
                notification_arr.image = image ? `${BASE_URL}/${image}` : null;
                await oneSignalNotificationSend(
                  title,
                  message,
                  action_json,
                  [player_id],
                  notification_arr.image // Pass image URL
                );
                callback(notification_arr);
              }
              else {
                callback({ other_user_id, player_id, key: "" });
              }
            });
          } else {
            callback(notification_arr);
          }
        });
      } else {
        callback(notification_arr);
      }
    });
}



async function oneSignalNotificationSendOwner(
  title,
  message,
  jsonData,
  player_id_arr,
  imageUrl = null  // Add imageUrl parameter
) {
  try {
    const oneSignalAppId = "3103e952-a0df-4841-a79a-6f221c8be76a";
    const oneSignalAuthorization = "os_v2_app_geb6suva35eedj42n4rbzc7hnlnri7jy4y6uafvocvbgr2o5ue5klxjij5hn6zr7m2eqi2qcq5v2cw5uxyrgizjzowy2ws5fa5g4mba";

    // Base notification fields
    const fields = {
      app_id: oneSignalAppId,
      contents: { en: message },
      headings: { en: title },
      include_player_ids: player_id_arr,
      data: { action_json: jsonData },
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
      priority: 10,
    };

    // Add image if available
    if (imageUrl) {
      // For Android
      fields.large_icon = imageUrl;
      fields.big_picture = imageUrl;

      // For iOS
      fields.ios_attachments = { url: imageUrl };
      fields.ios_category = "image";
    }

    const config = {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: "Basic " + oneSignalAuthorization,
      },
    };

    const response = await axios.post(
      "https://onesignal.com/api/v1/notifications",
      fields,
      config
    );

    return response.data;
  } catch (error) {
    console.error("Error sending OneSignal notification:", error.message);
    return null;
  }
}

async function oneSignalNotificationSendCallOwner(notification_arr) {

  if (notification_arr && notification_arr.length > 0) {
    for (const key of notification_arr) {
      const player_id_arr = [];

      if (key.player_id !== "") {
        player_id_arr.push(key.player_id);

        const title = key.title;

        const message = key.message;

        const action_json = key.action_json;

        return await oneSignalNotificationSendOwner(
          title,
          message,
          action_json,
          player_id_arr,
          key.image
        );
      }
    }
  } else {
    console.log("Notification array is empty. No notifications to send.");
  }
}


//==========================================================================

function InsertNotification(image, user_id, other_user_id, action, action_id, action_json, title, title_2, title_3, title_4, title_5, message, message_2, message_3, message_4, message_5, callback) {
  const read_status = "0";
  const delete_flag = "0";
  const sql = "INSERT INTO user_notification_message (image,user_id, other_user_id, action, action_id, action_json, title,title_2,title_3,title_4, message,message_2,message_3,message_4, read_status, delete_flag, createtime, updatetime) VALUES (?,?,?,?,?,?, ?, ?, ?, ?, ?, ?,?,?,?, ?, now(), now())";
  connection.query(sql, [image, user_id, other_user_id, action, action_id, action_json, title, title_2, title_3, title_4, message, message_2, message_3, message_4, read_status, delete_flag],
    (error, results) => {
      if (error) {
        callback("no");
      } else {
        callback("yes");
      }
    });
}

function getNotificationStatus(user_id, callback) {
  const sql = "SELECT user_id FROM user_master WHERE user_id = ?";
  connection.query(sql, [user_id], (error, results) => {
    if (error) {
      callback("no");
    } else {
      if (results.length > 0) {
        callback("yes");
      } else {
        callback("no");
      }
    }
  });
}

const getNotification = (request, response) => {
  const { user_id } = request.query;
  try {
    var sql1 = `SELECT user_id,active_flag FROM user_master WHERE delete_flag = 0 AND user_id = ?`;
    var values1 = [user_id];
    connection.query(sql1, values1, async (err, information) => {
      if (err) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, data: {} });
      }
      if (information.length === 0) {
        return response.status(404).json({ success: false, msg: languageMessages.msgUserNotFound });
      }
      if (information[0].active_flag === 0) {
        return response.status(200).json({ success: false, msg: languageMessages.accountdeactivated, active_status: 0 });
      }

      var sql = "SELECT um.username,um.image,um.f_name,um.l_name,unm.notification_message_id, unm.user_id, unm.other_user_id, unm.action, unm.action_id, unm.action_json, unm.title, unm.message, unm.title_2, unm.title_3, unm.title_4, unm.message_2, unm.message_3, unm.message_4, unm.title_ar, unm.message_arr, unm.read_status,unm.createtime FROM user_notification_message as unm , user_master as um WHERE unm.other_user_id = ? AND unm.delete_flag = 0 and um.user_id=unm.user_id ORDER BY unm.notification_message_id DESC";

      connection.query(sql, [user_id], async (err, info) => {
        if (err) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, err: err.message });
        }
        try {
          let notification_arr = await Promise.all(info.map(async (row) => {
            try {
              let date_time = calculateTimeElapsed(row.createtime);
              return {
                notification_message_id: row.notification_message_id,
                user_id: row.user_id,
                user_image: row.image != null ? row.image : "NA",
                other_user_id: row.other_user_id,
                username: row.username != null ? row.username : "NA",
                f_name: row.f_name != null ? row.f_name : "NA",
                l_name: row.l_name != null ? row.l_name : "NA",
                action: row.action,
                action_id: row.action_id,
                action_json: row.action_json,
                date_time: date_time,
                title: row.title,
                message: row.message,
                read_status: row.read_status,
                status: false,
              };
            } catch (error) {
              throw error.message;
            }
          })
          );

          let updatetime = moment().format("YYYY-MM-DD HH:mm:ss");
          const updateRead = `UPDATE user_notification_message SET read_status = 1, updatetime = ? WHERE delete_flag = 0 AND other_user_id = ?`;
          connection.query(updateRead, [updatetime, user_id], (updateError, updateReadResult) => { });
          if (notification_arr.length <= 0) {
            notification_arr = "NA";
          }
          return response.status(200).json({ success: true, message: languageMessages.msgDataFound, notification_arr: notification_arr });
        } catch (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
        }
      });
    });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};

function calculateTimeElapsed(timestamp) {
  const givenTime = new Date(timestamp);
  const newTime = moment().format("YYYY-MM-DD HH:mm:ss");
  const currentTime = new Date(newTime);
  const timeDifference = currentTime - givenTime;
  const seconds = Math.floor(timeDifference / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);
  if (years > 0) {
    return `${years} year${years > 1 ? "s" : ""} ago`;
  } else if (months > 0) {
    return `${months} month${months > 1 ? "s" : ""} ago`;
  } else if (days > 0) {
    return `${days} day${days > 1 ? "s" : ""} ago`;
  } else if (hours > 0) {
    return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  } else {
    return `${seconds} second${seconds > 1 ? "s" : ""} ago`;
  }
}

// delete notification start

const deleteSingleNotification = (request, response) => {
  const { user_id, notification_message_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "user_id" });
    }
    if (!notification_message_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "notification_message_id" });
    }

    var sql1 = `SELECT user_id,active_flag FROM user_master WHERE delete_flag = 0 AND user_id = ?`;
    var values1 = [user_id];
    connection.query(sql1, values1, async (err, information) => {
      if (err) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, data: {} });
      }
      if (information.length === 0) {
        return response.status(404).json({ success: false, msg: languageMessages.msgUserNotFound, data: {} });
      }

      if (information[0].active_flag === 0) {
        return response.status(200).json({ success: false, msg: languageMessages.accountdeactivated, active_status: 0 });
      }
    });

    // cheak user end

    var sql1 = `SELECT notification_message_id FROM user_notification_message WHERE delete_flag = 0 AND notification_message_id = ?`;

    var values1 = [notification_message_id];

    connection.query(sql1, values1, async (err, information) => {
      if (err) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, data: {} });
      }
      if (information.length === 0) {
        return response.status(200).json({ success: false, msg: languageMessages.NotificatiomsgDataFound, data: {} });
      }
      var sqlNotification = "SELECT notification_message_id,user_id FROM user_notification_message where notification_message_id = ? AND other_user_id = ?  AND delete_flag = 0";

      connection.query(sqlNotification, [notification_message_id, user_id], (err, result) => {
        if (err) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: "6" });
        } else {
          let delete_flag = 1;
          var sqlNotification = "UPDATE user_notification_message SET delete_flag = ? ,updatetime= now() WHERE notification_message_id=? AND other_user_id = ? ";
          connection.query(sqlNotification, [delete_flag, notification_message_id, user_id], (err, result) => {
            if (err) {
              return response.status(200).json({
                success: false, msg: languageMessages.internalServerError, key: "2",
              });
            } else {
              return response.status(200).json({
                success: true, msg: languageMessages.notificationDelete,
              });
            }
          });
        }
      }
      );
    });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
  }
};

// delete notification end

// delete All notification start

const deleteAllNotification = (request, response) => {
  const { user_id } = request.body;

  try {
    if (!user_id) {
      return response
        .status(200)
        .json({
          success: false,
          msg: languageMessages.msg_empty_param,
          key: "user_id",
        });
    }

    // cheak user start

    var sql1 = `SELECT user_id,active_flag FROM user_master WHERE delete_flag = 0 AND user_id = ?`;

    var values1 = [user_id];

    connection.query(sql1, values1, async (err, information) => {
      if (err) {
        return response
          .status(200)
          .json({
            success: false,
            msg: languageMessages.internalServerError,
            data: {},
          });
      }

      if (information.length === 0) {
        return response
          .status(404)
          .json({
            success: false,
            msg: languageMessages.msgUserNotFound,
            data: {},
          });
      }

      if (information[0].active_flag === 0) {
        return response
          .status(200)
          .json({
            success: false,
            msg: languageMessages.accountdeactivated,
            active_status: 0,
          });
      }
    });

    // cheak user end

    var sqlNotification =
      "SELECT notification_message_id FROM user_notification_message where other_user_id = ?  AND delete_flag = 0";

    connection.query(sqlNotification, [user_id], (err, result) => {
      if (err) {
        return response
          .status(200)
          .json({
            success: false,
            msg: languageMessages.internalServerError,
            key: "6",
          });
      } else {
        let delete_flag = 1;

        var sqlNotification =
          "UPDATE user_notification_message SET delete_flag = ? ,updatetime= now() WHERE  other_user_id = ? ";

        connection.query(
          sqlNotification,
          [delete_flag, user_id],
          (err, result) => {
            if (err) {
              return response
                .status(200)
                .json({
                  success: false,
                  msg: languageMessages.internalServerError,
                  key: "2",
                });
            } else {
              return response
                .status(200)
                .json({
                  success: true,
                  msg: languageMessages.notificationDelete,
                });
            }
          }
        );
      }
    });
  } catch (error) {
    console.error("Error in try block:", error);

    return response
      .status(200)
      .json({ success: false, msg: languageMessages.internalServerError });
  }
};


// async function oneSignalNotificationSend(
//   title,
//   message,
//   jsonData,
//   player_id_arr
// ) {
//   try {
//     const oneSignalAppId = "e55e569a-73a2-409d-bfa3-b790d8ec642d";

//     const oneSignalAuthorization = "os_v2_app_4vpfngttujaj3p5dw6inr3defvrlfupplwmuxqfp3dmbv3txaez2l3s3ugxbpxtkflbtz5slpjgcsyzucf2gv26lk6povmkyuzk6b2i";

//     const fields = {
//       app_id: oneSignalAppId,

//       contents: { en: message },

//       headings: { en: title },

//       include_player_ids: player_id_arr,

//       data: { action_json: jsonData },

//       ios_badgeType: "Increase",

//       ios_badgeCount: 1,

//       priority: 10,
//     };

//     const config = {
//       headers: {
//         "Content-Type": "application/json; charset=utf-8",

//         Authorization: "Basic " + oneSignalAuthorization,
//       },
//     };


//     var response = await axios.post(
//       "https://onesignal.com/api/v1/notifications",
//       fields,
//       config
//     );

//     return response.data;
//   } catch (error) {
//     console.error("Error sending OneSignal notification:", error.message);

//     return null;
//   }
// }


async function oneSignalNotificationSend(
  title,
  message,
  jsonData,
  player_id_arr,
  imageUrl = null  // Add imageUrl parameter
) {
  try {
    const oneSignalAppId = "e55e569a-73a2-409d-bfa3-b790d8ec642d";
    const oneSignalAuthorization = "os_v2_app_4vpfngttujaj3p5dw6inr3defvrlfupplwmuxqfp3dmbv3txaez2l3s3ugxbpxtkflbtz5slpjgcsyzucf2gv26lk6povmkyuzk6b2i";

    // Base notification fields
    const fields = {
      app_id: oneSignalAppId,
      contents: { en: message },
      headings: { en: title },
      include_player_ids: player_id_arr,
      data: { action_json: jsonData },
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
      priority: 10,
    };

    // Add image if available
    if (imageUrl) {
      // For Android
      fields.large_icon = imageUrl;
      fields.big_picture = imageUrl;

      // For iOS
      fields.ios_attachments = { url: imageUrl };
      fields.ios_category = "image";
    }

    const config = {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: "Basic " + oneSignalAuthorization,
      },
    };

    const response = await axios.post(
      "https://onesignal.com/api/v1/notifications",
      fields,
      config
    );

    return response.data;
  } catch (error) {
    console.error("Error sending OneSignal notification:", error.message);
    return null;
  }
}

async function oneSignalNotificationSendCall(notification_arr) {

  if (notification_arr && notification_arr.length > 0) {
    for (const key of notification_arr) {
      const player_id_arr = [];

      if (key.player_id !== "") {
        player_id_arr.push(key.player_id);

        const title = key.title;

        const message = key.message;

        const action_json = key.action_json;

        return await oneSignalNotificationSend(
          title,
          message,
          action_json,
          player_id_arr,
          key.image
        );
      }
    }
  } else {
    console.log("Notification array is empty. No notifications to send.");
  }
}

async function getUserPlayerId(user_id, callback) {
  try {
    if (!user_id) return "no";

    connection.query(
      "SELECT player_id FROM user_notification WHERE user_id = ?",
      [user_id],
      (err, result) => {
        if (err) {
          console.log("error : ", err);
        }

        if (result.length > 0) {
          let player_id = result[0].player_id;

          if (player_id === "123456") {
            player_id = "no";
          }

          //console.log('player_id',player_id)

          callback(player_id);
        } else {
          //console.log('player_id',player_id)

          // return 'no';

          callback("no");
        }
      }
    );
  } catch (error) {
    console.error("Error executing query:", error.message);

    return null;
  }
}

// get notification count start

const getNotificationCount = async (request, response) => {
  const { user_id } = request.query;

  try {
    if (!user_id) {
      return response
        .status(200)
        .json({
          success: false,
          msg: languageMessages.msg_empty_param,
          key: "user_id",
        });
    }

    var sqlVal =
      "SELECT user_id,active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";

    await connection.query(sqlVal, [user_id], async (err, info) => {
      if (err) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessages.internalServerError });
      }

      if (info.length <= 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessages.msgUserNotFound });
      }

      if (info[0].active_flag === 0) {
        return response
          .status(200)
          .json({
            success: false,
            msg: languageMessages.accountdeactivated,
            active_status: 0,
          });
      }

      // check notification count start

      const getCount =
        "SELECT count(notification_message_id) as count FROM user_notification_message WHERE delete_flag=0 and other_user_id=? and read_status = 0";

      await connection.query(
        getCount,
        [user_id],
        (getCountError, getCountResult) => {
          if (getCountError) {
            return response
              .status(200)
              .json({
                success: false,
                msg: languageMessages.internalServerError,
                getCountError,
              });
          }

          let notificationCount = 0;

          if (getCountResult.length > 0) {
            notificationCount = getCountResult[0].count;
          }

          return response
            .status(200)
            .json({
              success: true,
              msg: languageMessages.msgDataFound,
              notificationCount,
            });
        }
      );

      // check notification count end
    });
  } catch (error) {
    return response
      .status(200)
      .json({
        success: false,
        msg: languageMessages.internalServerError,
        error,
      });
  }
};

// get notification count end

// notification count start

function getNotificationCountOtherUser(user_id) {
  const getCount =
    "SELECT count(notification_message_id) as count FROM user_notification_message WHERE delete_flag=0 and other_user_id=? and read_status = 0";
  return new Promise((resolve, reject) => {
    connection.query(getCount, [user_id], (err, result) => {
      if (err) {
        return reject(err);
      } else {
        return resolve(result[0].count);
      }
    });
  });
}

// notification count end

module.exports = {
  getNotificationArrSingle,

  getNotificationArrSingleOwner,

  getNotification,

  deleteSingleNotification,

  deleteAllNotification,

  oneSignalNotificationSendCall,

  oneSignalNotificationSendCallOwner,

  getNotificationCount,

  getNotificationCountOtherUser,
};
