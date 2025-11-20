const connection = require("../connection/db");
const moment = require("moment");
const { hashPassword } = require("./function")
const languageMessages = require("./languageMessages");
const CommonModel = require("../common_function/common_function");
const { contactUsMailer, ActivateDeactivateMailUser, mailBodyActivateDeactivateUser, mailerAccountStaffCreate, mailerAccountSubAdminCreate, mailerAccountOwnerCreate } = require("./mailer");
let createtime = moment().tz('Asia/kolkata').format('YYYY-MM-DD HH:mm:ss');
let updatetime = moment().tz('Asia/kolkata').format('YYYY-MM-DD HH:mm:ss');
const { getNotificationArrSingle, oneSignalNotificationSendCall } = require("./notification");
const { decode } = require('base-64');
const { error } = require("console");
// const { request } = require("http");
// const { response } = require("express");
// const { resolve } = require("path");
// const { reject, retry, tryEach } = require("async");
// const { resolveSoa } = require("dns");
// Get all dashboar count
const dashboardCount = async (request, response) => {
  try {
    let usercount = 0;
    let tripcount = 0;
    let ownercount = 0;
    let staffcount = 0;
    let boatcount = 0;
    let contactusCount = 0;
    let earningcount = 0;
    usercount = await userCount();
    tripcount = await tripCount();
    ownercount = await OwnerCount();
    staffcount = await StaffCount();
    boatcount = await BoatCount();
    contactusCount = await ContactCount();
    earningcount = await EarningCount();
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, usercount: usercount, tripcount: tripcount, ownercount: ownercount, staffcount: staffcount, boatcount: boatcount, contactusCount: contactusCount, earningcount: earningcount })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// Fetch all Users in Manage user section
const FetchAllUsers = async (request, response) => {
  try {
    let fetchUser = await new Promise((resolve, reject) => {
      let fetch = "SELECT um.user_id , um.name , um.email , um.active_flag , um.image , um.dob , um.mobile , cm.country_name , ccm.city_name, um.createtime FROM user_master um JOIN country_master cm ON um.country_id = cm.country_id JOIN city_master ccm ON um.city_id= ccm.city_id WHERE um.delete_flag = 0 AND um.user_type = 1 AND um.profile_complete = 1 ORDER BY um.createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) reject(error);
        else resolve(result)
      })
    });
    if (fetchUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, user_arr: [] })
    }
    let user_arr = [];
    for (let data of fetchUser) {
      user_arr.push({
        user_id: data.user_id,
        name: data.name,
        email: data.email,
        mobile: data.mobile,
        dob: data.dob,
        image: data.image,
        active_flag: data.active_flag,
        country_name: data.country_name,
        city_name: data.city_name,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, user_arr: user_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// activate deactivate user
const ActivateDeactivateUser = async (request, response) => {
  const { user_id } = request.body;
  if (!user_id) {
    return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
  }
  try {
    const checkUserQuery = "SELECT user_id, active_flag , name, email FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUserQuery, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
      }
      if (res.length === 0) {
        return response.status(200).json({ success: false, msg: languageMessages.msgUserNotFound });
      }
      const user = res[0];
      const userName = user.name;
      const userEmail = user.email;
      const newActiveFlag = user.active_flag === 1 ? 0 : 1;
      const newStatusMsg = user.active_flag === 1 ? "Deactivated" : "Activated";
      const updateUserQuery = "UPDATE user_master SET active_flag = ? WHERE user_id = ?";
      connection.query(updateUserQuery, [newActiveFlag, user_id], async (err, result) => {
        if (err) {
          return response.status(200).json({ success: false, msg: "Internal server error" });
        }
        if (result.affectedRows > 0) {
          const subject = "Account Info";
          const app_name = "My Boat";
          const app_logo = process.env.LOGO;
          const mailBody = mailBodyActivateDeactivateUser({ userName, newStatusMsg, app_name, app_logo });
          try {
            const mailResponse = await ActivateDeactivateMailUser(userEmail, subject, mailBody);
            if (mailResponse.success) {
              return response.status(200).json({ success: true, msg: languageMessages.EmailSent });
            } else {
              return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '1' });
            }
          } catch (error) {
            return response.status(200).json({
              success: false, msg: languageMessages.internalServerError, error: error.message
            });
          }
        } else {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' });
        }
      });
    });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
// view user count 
const viewUserById = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    const checkUser = await new Promise((resolve, reject) => {
      let check = "SELECT um.user_id , um.name , um.email , um.active_flag , um.image , um.dob , um.address, um.mobile , cm.country_name , ccm.city_name, um.createtime FROM user_master um JOIN country_master cm ON um.country_id = cm.country_id JOIN city_master ccm ON um.city_id= ccm.city_id WHERE um.user_type = 1 AND um.profile_complete = 1 AND um.user_id = ? ORDER BY um.createtime DESC";
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      });
    })
    if (checkUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, user_arr: [] })
    }
    let user_arr = [];
    let data = checkUser[0];
    user_arr.push({
      user_id: data.user_id,
      name: data.name,
      email: data.email,
      mobile: data.mobile,
      address: data.address,
      dob: moment(data.dob).format("DD-MM-YYYY"),
      image: data.image,
      active_flag: data.active_flag,
      country_name: data.country_name,
      city_name: data.city_name,
      createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
    })
    return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, user_arr: user_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch user's trip
const fetchUserTripDetails = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    const fetchTripBooking = await new Promise((resolve, reject) => {
      let check = "SELECT DATE_FORMAT(tbm.date, '%Y-%m-%d') AS booking_date, tbm.trip_booking_id, tbm.trip_id, tbm.random_booking_id, tbm.date, tbm.hours, tbm.booking_time, tbm.total_amount, tbm.transaction_id , tbm.createtime, tm.trip_name_english FROM trip_booking_master tbm JOIN trip_master tm ON tbm.trip_id = tm.trip_id WHERE tbm.delete_flag = 0 AND tbm.user_id = ?";
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      });
    })
    if (fetchTripBooking.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, trip_arr: [] })
    }
    let trip_arr = [];
    for (let data of fetchTripBooking) {
      let current_date = moment().format("YYYY-MM-DD")
      let booking_date = data.booking_date;
      let status = 0;
      if (booking_date > current_date) {
        status = 0;
      }
      else if (booking_date == current_date) {
        status = 1;
      }
      else if (booking_date < current_date) {
        status == 2
      }
      trip_arr.push({
        trip_booking_id: data.trip_booking_id,
        random_booking_id: data.random_booking_id,
        trip_id: data.trip_id,
        date: moment(data.date).format("DD-MM-YYYY"),
        hours: data.hours,
        booking_time: data.booking_time,
        total_amount: data.total_amount,
        transaction_id: data.transaction_id,
        trip_name_english: data.trip_name_english,
        status: status,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      });
    }
    return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, trip_arr: trip_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// Fetch all deleted Users in Manage deleted user section
const fetchAllDeletedUsers = async (request, response) => {
  try {
    let fetchUser = await new Promise((resolve, reject) => {
      let fetch = "SELECT um.user_id , um.name , um.email ,um.delete_reason, um.active_flag , um.image , um.dob , um.mobile , cm.country_name , ccm.city_name, um.createtime FROM user_master um JOIN country_master cm ON um.country_id = cm.country_id JOIN city_master ccm ON um.city_id= ccm.city_id WHERE um.delete_flag = 1 AND um.user_type = 1  ORDER BY um.createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) reject(error);
        else resolve(result)
      })
    });
    if (fetchUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, user_arr: [] })
    }
    let user_arr = [];
    for (let data of fetchUser) {
      user_arr.push({
        user_id: data.user_id,
        name: data.name,
        email: data.email,
        mobile: data.mobile,
        dob: data.dob,
        image: data.image,
        delete_reason: data.delete_reason,
        active_flag: data.active_flag,
        country_name: data.country_name,
        city_name: data.city_name,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, user_arr: user_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
//get all contact us 
const getContactUsDetails = async (request, response) => {
  try {
    const delete_flag = 0;
    const value = [delete_flag];
    //get details start
    const sql =
      "SELECT contact_id, user_id, name, email, message,subject, reply_datetime, status, createtime, updatetime FROM contact_us_master WHERE delete_flag = ? ORDER BY createtime DESC";
    connection.query(sql, value, (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: err.message,
        });
      }
      if (result.length > 0) {
        const contact_us_arr = result.map((data) => ({
          contact_id: data.contact_id,
          name: data.name,
          user_id: data.user_id,
          email: data.email,
          message: data.message,
          reply_datetime: data.reply_datetime,
          status: data.status,
          subject: data.subject,
          updatetime: data.updatetime,
          createtime: data.createtime
        }));
        if (contact_us_arr.length <= 0) {
          contact_us_arr = [];
        }
        return response.status(200).json({
          success: true,
          message: languageMessages.msgDataFound,
          contact_us_arr: contact_us_arr,
        });
      } else {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgDataNotFound,
          contact_us_arr: []
        });
      }
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message,
    });
  }
};
//contact us Send Reply 
const sendReply = async (request, response) => {
  const { contact_id, email, reply } = request.body
  try {
    if (!contact_id) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'contact_id'
      })
    }
    if (!email) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'email'
      })
    }
    if (!reply) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'reply'
      })
    }
    //check mail exist 
    const sql = "SELECT email, user_id, name, active_flag FROM user_master WHERE email = ? AND delete_flag=0"
    connection.query(sql, [email], async (err, info) => {
      if (err) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: err.message
        })
      }
      if (info.length <= 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgUserNotFound
        })
      }
      if (info[0].active_flag === 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.accountDeactivate
        })
      }
      let userName = info[0].name
      //send mail start
      const postData = {
        fromName: "My Boat App",
        userEmail: email,
        userName: userName,
        message: reply,
        mailContent: `<div style="white-space: pre-wrap; font-family: Arial, Helvetica, sans-serif;">
        Dear ${userName},<br />
        Thank you for reaching out to us. We have received your message<br/> and our team has reviewed your inquiry.<br/>
        <b>${reply}</b><br/>
        If you have any further questions or need additional assistance<br/>please don’t hesitate to reply to this email or contact us.<br />
        We appreciate your patience and look forward to helping you resolve this matter.
        </div>`
      }
      console.log("app name", postData.message);
      try {
        await contactUsMailer(postData)
          .then(async (data) => {
            if (data.status === "yes") {
              //update replied date time 
              const repliedsql = "UPDATE contact_us_master SET status = 1, reply = ?, reply_datetime = ?, createtime=? WHERE contact_id = ?"
              connection.query(repliedsql, [postData.message, updatetime, createtime, contact_id], (repliedError, repliedResult) => {
                if (repliedError) {
                  return response.status(200).json({
                    success: false,
                    message: languageMessages.internalServerError,
                    error: repliedError.message
                  })
                }
                if (repliedResult.affectedRows > 0) {
                  return response.status(200).json({
                    success: true,
                    message: languageMessages.emailSentSuccessfully,
                    info: info,
                  });
                }
              })
            }
            else {
              return response.status(200).json({
                success: false,
                message: languageMessages.emailNotSent
              })
            }
          });
      } catch (mailError) {
        return response.status(200).json({
          success: false,
          message: languageMessages.emailNotSent,
          error: mailError.message
        })
      }
    })
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message,
    });
  }
}
//get contact us reply 
const getContactUsReply = async (request, response) => {
  const { contact_id } = request.body
  try {
    if (!contact_id) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'contact_id'
      })
    }
    const getSql = "SELECT reply, contact_id FROM contact_us_master WHERE contact_id = ? AND delete_flag = 0"
    connection.query(getSql, [contact_id], (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          error: err.message
        })
      }
      if (result.length <= 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.msgDataNotFound,
        })
      }
      const reply_arr = result.map(data => ({
        contact_id: data.contact_id,
        reply: data.reply
      }))
      return response.status(200).json({
        success: true,
        msg: languageMessages.msgDataFound,
        reply_arr: reply_arr
      })
    })
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message,
    });
  }
}
//user tabular list 
const getUserTabularList = async (request, response) => {
  const { from_date, to_date } = request.body
  try {
    if (!from_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'from_date'
      })
    }
    if (!to_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'to_date'
      })
    }
    const adjustedToDate = new Date(to_date);
    adjustedToDate.setUTCHours(23, 59, 59, 999);
    const formattedToDate = adjustedToDate.toISOString();
    const user_type = 1
    const sql =
      "SELECT user_id, image, f_name, l_name, name, mobile, email, active_flag, createtime, approve_flag FROM user_master WHERE delete_flag= 0 AND profile_complete = 1 AND user_type = ? AND createtime >= ? AND createtime <= ? ORDER BY createtime DESC";
    const value = [user_type, from_date, formattedToDate]
    connection.query(sql, value, (userError, userResult) => {
      if (userError) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: userError.message,
        });
      }
      if (userResult.length <= 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgDataNotFound,
          user_arr: [],
        });
      } else {
        // var data = userResult[0]
        var user_arr = userResult.map((data) => ({
          user_id: data.user_id,
          image: data.image,
          name: data.name,
          f_name: data.f_name,
          l_name: data.l_name,
          mobile: data.mobile,
          email: data.email,
          active_flag: data.active_flag,
          approve_flag: data.approve_flag,
          createtime: data.createtime,
        }));
        // if (user_arr.length <= 0) {
        //   return response.status(200).json({
        //     success: true,
        //     message: languageMessages.msgDataFound,
        //     user_arr: []
        //   })
        // }
        return response.status(200).json({
          success: true,
          message: languageMessages.msgDataFound,
          user_arr: user_arr
        })
      }
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message
    });
  }
}
//user Owner list 
const getOwnerTabularList = async (request, response) => {
  const { from_date, to_date } = request.body
  try {
    if (!from_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'from_date'
      })
    }
    if (!to_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'to_date'
      })
    }
    const adjustedToDate = new Date(to_date);
    adjustedToDate.setUTCHours(23, 59, 59, 999);
    const formattedToDate = adjustedToDate.toISOString();
    const user_type = 3
    const sql =
      "SELECT user_id, image, f_name, l_name, name, mobile, email, active_flag, createtime, approve_flag FROM user_master WHERE delete_flag= 0 AND profile_complete = 1 AND user_type = ? AND createtime BETWEEN ? AND ? ORDER BY createtime DESC";
    const value = [user_type, from_date, to_date]
    connection.query(sql, value, (userError, userResult) => {
      if (userError) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: userError.message,
        });
      }
      if (userResult.length <= 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgDataNotFound,
          user_arr: [],
        });
      } else {
        // var data = userResult[0]
        var user_arr = userResult.map((data) => ({
          user_id: data.user_id,
          image: data.image,
          name: data.name,
          f_name: data.f_name,
          l_name: data.l_name,
          mobile: data.mobile,
          email: data.email,
          active_flag: data.active_flag,
          approve_flag: data.approve_flag,
          createtime: data.createtime,
        }));
        // if (user_arr.length <= 0) {
        //   return response.status(200).json({
        //     success: true,
        //     message: languageMessages.msgDataFound,
        //     user_arr: []
        //   })
        // }
        return response.status(200).json({
          success: true,
          message: languageMessages.msgDataFound,
          user_arr: user_arr
        })
      }
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message
    });
  }
}
//user Owner list 
const staffTabularList = async (request, response) => {
  const { from_date, to_date } = request.body
  try {
    if (!from_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'from_date'
      })
    }
    if (!to_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'to_date'
      })
    }
    // const adjustedToDate = new Date(to_date);
    // adjustedToDate.setUTCHours(23, 59, 59, 999);
    // const formattedToDate = adjustedToDate.toISOString();
    const user_type = 2
    const sql = `
    SELECT 
        u.user_id, 
        u.image, 
        u.f_name, 
        u.l_name, 
        u.staff_id,
        u.name, 
        u.mobile, 
        u.email, 
        u.active_flag, 
        u.createtime, 
        u.approve_flag,
        o.name AS owner_name
      FROM 
        user_master u
      LEFT JOIN 
        user_master o ON u.owner_id = o.user_id
      WHERE 
        u.delete_flag = 0 
        AND u.user_type = ? 
        AND u.createtime BETWEEN ? AND ?
      ORDER BY 
        u.createtime DESC;
    `
    // "SELECT user_id, image, f_name, l_name, name, mobile, email, active_flag, createtime, approve_flag FROM user_master WHERE delete_flag= 0 AND profile_complete = 1 AND user_type = ? AND createtime >= ? AND createtime <= ? ORDER BY createtime DESC";
    const value = [user_type, from_date, to_date]
    connection.query(sql, value, (userError, userResult) => {
      if (userError) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: userError.message,
        });
      }
      if (userResult.length <= 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgDataNotFound,
          user_arr: [],
        });
      } else {
        // var data = userResult[0]
        var user_arr = userResult.map((data) => ({
          user_id: data.user_id,
          image: data.staff_id,
          name: data.name,
          owner_name: data.owner_name,
          f_name: data.f_name,
          l_name: data.l_name,
          mobile: data.mobile,
          email: data.email,
          active_flag: data.active_flag,
          approve_flag: data.approve_flag,
          createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
        }));
        // if (user_arr.length <= 0) {
        //   return response.status(200).json({
        //     success: true,
        //     message: languageMessages.msgDataFound,
        //     user_arr: []
        //   })
        // }
        return response.status(200).json({
          success: true,
          message: languageMessages.msgDataFound,
          user_arr: user_arr
        })
      }
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message
    });
  }
}
//trip tabular lists 
const getTripTabularList = async (request, response) => {
  const { from_date, to_date } = request.body
  try {
    if (!from_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'from_date'
      })
    }
    if (!to_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'to_date'
      })
    }
    const adjustedToDate = new Date(to_date);
    adjustedToDate.setUTCHours(23, 59, 59, 999);
    const formattedToDate = adjustedToDate.toISOString();
    const sql =
      `SELECT tm.trip_id, tm.random_id, tm.trip_name_english, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english,tm.advertisement_type, tm.contact_number, tm.gender, tm.country_id, tm.city_id, tm.trip_type_id,tm.pickup_point,tm.max_people, tm.description_english,tm.coupon_discount, tm.discount, tm.trip_time, tm.from_time, tm.to_time, tm.minimum_hours, tm.idle_hours, tm.free_to_cancel,cm.country_name, ccm.city_name, ttm.name_english,
                   tm.trip_date, tm.dates, bm.boat_name_english 
            FROM trip_master tm 
            JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN country_master cm ON tm.country_id=cm.country_id JOIN city_master ccm ON tm.city_id=ccm.city_id JOIN trip_type_master ttm ON tm.trip_type_id=ttm.trip_type_id
            WHERE tm.delete_flag = 0 AND tm.createtime BETWEEN ? AND ? ORDER BY createtime DESC`;
    const value = [from_date, to_date]
    connection.query(sql, value, (tripError, tripResult) => {
      if (tripError) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: tripError.message,
        });
      }
      if (tripResult.length <= 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgDataNotFound,
          trip_arr: [],
        });
      } else {
        var trip_arr = tripResult.map((data) => ({
          trip_id: data.trip_id,
          random_id: data.random_id,
          trip_name_english: data.trip_name_english,
          price_per_hour: data.price_per_hour,
          trip_image: data.trip_image,
          captain_name_english: data.captain_name_english,
          destination_english: "Indore M.P.",
          advertisement_type: data.advertisement_type,
          contact_number: data.contact_number,
          gender: data.gender,
          country: data.country_name,
          city: data.city_name,
          trip_type_id: data.trip_type_id,
          trip_type_name: data.name_english,
          pickup_point: data.pickup_point,
          max_people: data.max_people,
          description_english: data.description_english,
          coupon_discount: data.coupon_discount,
          discount: data.discount,
          trip_time: data.trip_time,
          from_time: data.from_time,
          to_time: data.to_time,
          minimum_hours: data.minimum_hours,
          idle_hours: data.idle_hours,
          free_to_cancel: data.free_to_cancel,
          trip_date: data.trip_date,
          dates: data.dates,
          boat_name_english: data.boat_name_english,
          createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
        }));
        return response.status(200).json({
          success: true,
          message: languageMessages.msgDataFound,
          trip_arr: trip_arr
        })
      }
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message
    });
  }
}
//Earnigng tabular lists 
const getEarningTabularList = async (request, response) => {
  const { from_date, to_date } = request.body
  try {
    if (!from_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'from_date'
      })
    }
    if (!to_date) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'to_date'
      })
    }
    const adjustedToDate = new Date(to_date);
    adjustedToDate.setUTCHours(23, 59, 59, 999);
    const formattedToDate = adjustedToDate.toISOString();
    const sql =
      `SELECT tm.trip_id, tm.random_id, tm.trip_name_english,tbm.transaction_id,tbm.total_amount, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english, dm.destination_english,tm.advertisement_type, tm.contact_number, tm.gender, tm.country_id, tm.city_id, tm.trip_type_id,tm.pickup_point,tm.max_people, tm.description_english,tm.coupon_discount, tm.discount, tm.trip_time, tm.from_time, tm.to_time, tm.minimum_hours, tm.idle_hours, tm.free_to_cancel,cm.country_name, ccm.city_name, ttm.name_english,tm.trip_date, tm.dates, bm.boat_name_english FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN destination_master dm ON tm.destination_id=dm.destination_id JOIN country_master cm ON tm.country_id=cm.country_id JOIN city_master ccm ON tm.city_id=ccm.city_id JOIN trip_type_master ttm ON tm.trip_type_id=ttm.trip_type_id JOIN trip_booking_master as tbm ON tbm.trip_id = tm.trip_id join user_master as um ON tbm.user_id = um.user_id  WHERE tm.createtime >= ? AND tm.createtime <= ? ORDER BY createtime DESC`;
    const value = [from_date, formattedToDate]
    connection.query(sql, value, (tripError, tripResult) => {
      if (tripError) {
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: tripError.message,
        });
      }
      if (tripResult.length <= 0) {
        return response.status(200).json({
          success: false,
          message: languageMessages.msgDataNotFound,
          trip_arr: [],
        });
      } else {
        var trip_arr = tripResult.map((data) => ({
          trip_id: data.trip_id,
          random_id: data.random_id,
          trip_name_english: data.trip_name_english,
          price_per_hour: data.price_per_hour,
          trip_image: data.trip_image,
          captain_name_english: data.captain_name_english,
          destination_english: data.destination_english,
          advertisement_type: data.advertisement_type,
          contact_number: data.contact_number,
          gender: data.gender,
          country: data.country_name,
          transaction_id: data.transaction_id,
          total_amount: data.total_amount,
          city: data.city_name,
          trip_type_id: data.trip_type_id,
          trip_type_name: data.name_english,
          pickup_point: data.pickup_point,
          max_people: data.max_people,
          description_english: data.description_english,
          coupon_discount: data.coupon_discount,
          discount: data.discount,
          trip_time: data.trip_time,
          from_time: data.from_time,
          to_time: data.to_time,
          minimum_hours: data.minimum_hours,
          idle_hours: data.idle_hours,
          free_to_cancel: data.free_to_cancel,
          trip_date: data.trip_date,
          dates: data.dates,
          boat_name_english: data.boat_name_english,
          createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
        }));
        return response.status(200).json({
          success: true,
          message: languageMessages.msgDataFound,
          trip_arr: trip_arr
        })
      }
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: languageMessages.internalServerError,
      error: err.message
    });
  }
}
// user analytics report 
const getUserAnalyticalReports = async (req, res) => {
  const data = req.query;
  if (!data) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 1 }
    return res.json(record);
  } else if (!data.action) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 2 }
    return res.json(record);
  }
  else if (data.action !== 'get_user_analytics_report') {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 3 }
    return res.json(record);
  } else {
    try {
      const month_report_arr = [];
      const year_report_arr = [];
      const month_arr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const current_year = new Date().getFullYear();
      for (let i = 0; i < month_arr.length; i++) {
        const month_text = month_arr[i];
        const current_month = i + 1;
        const month_user_arr = await CommonModel.getUserAnalyticalReports('monthly', current_year, current_month, 'All');
        month_report_arr.push({ month: month_text, month_user_arr: month_user_arr });
      }
      for (let i = 2024; i <= current_year; i++) {
        const year_user_arr = await CommonModel.getUserAnalyticalReports('yearly', i, '', 'All');
        year_report_arr.push({ year: i, year_user_arr: year_user_arr });
      }
      const record = { success: true, msg: languageMessages.msgDataFound, data: { month_report_arr, year_report_arr } };
      return res.json(record);
    } catch (error) {
      console.log("database error key 2:", error);
      const record = { success: false, msg: languageMessages.internalServerError, key: error };
      return res.json(record);
    }
  }
};
// user Staff  Analytical report 
const getStaffAnalyticalReports = async (req, res) => {
  const data = req.query;
  if (!data) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 1 }
    return res.json(record);
  } else if (!data.action) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 2 }
    return res.json(record);
  }
  else if (data.action !== 'get_user_analytics_report') {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 3 }
    return res.json(record);
  } else {
    try {
      const month_report_arr = [];
      const year_report_arr = [];
      const month_arr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const current_year = new Date().getFullYear();
      for (let i = 0; i < month_arr.length; i++) {
        const month_text = month_arr[i];
        const current_month = i + 1;
        const month_user_arr = await CommonModel.getStaffAnalyticalReports('monthly', current_year, current_month, 'All');
        month_report_arr.push({ month: month_text, month_user_arr: month_user_arr });
      }
      for (let i = 2024; i <= current_year; i++) {
        const year_user_arr = await CommonModel.getStaffAnalyticalReports('yearly', i, '', 'All');
        year_report_arr.push({ year: i, year_user_arr: year_user_arr });
      }
      const record = { success: true, msg: languageMessages.msgDataFound, data: { month_report_arr, year_report_arr } };
      return res.json(record);
    } catch (error) {
      console.log("database error key 2:", error);
      const record = { success: false, msg: languageMessages.internalServerError, key: error };
      return res.json(record);
    }
  }
};
//owner analytics report 
const getOwnerAnalyticalReports = async (req, res) => {
  const data = req.query;
  if (!data) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 1 }
    return res.json(record);
  } else if (!data.action) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 2 }
    return res.json(record);
  }
  else if (data.action !== 'get_owner_analytics_report') {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 3 }
    return res.json(record);
  } else {
    try {
      const month_report_arr = [];
      const year_report_arr = [];
      const month_arr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const current_year = new Date().getFullYear();
      for (let i = 0; i < month_arr.length; i++) {
        const month_text = month_arr[i];
        const current_month = i + 1;
        const month_user_arr = await CommonModel.getOwnerAnalyticalReports('monthly', current_year, current_month, 'All');
        month_report_arr.push({ month: month_text, month_user_arr: month_user_arr });
      }
      for (let i = 2024; i <= current_year; i++) {
        const year_user_arr = await CommonModel.getOwnerAnalyticalReports('yearly', i, '', 'All');
        year_report_arr.push({ year: i, year_user_arr: year_user_arr });
      }
      const record = { success: true, msg: languageMessages.msgDataFound, data: { month_report_arr, year_report_arr } };
      return res.json(record);
    } catch (error) {
      console.log("database error key 2:", error);
      const record = { success: false, msg: languageMessages.internalServerError, key: error };
      return res.json(record);
    }
  }
};
//trip analytical 
const getTripAnalyticalReports = async (req, res) => {
  const data = req.query;
  if (!data) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 1 }
    return res.json(record);
  } else if (!data.action) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 2 }
    return res.json(record);
  }
  else if (data.action !== 'get_trip_analytics_report') {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 3 }
    return res.json(record);
  } else {
    try {
      const month_report_arr = [];
      const year_report_arr = [];
      const month_arr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const current_year = new Date().getFullYear();
      for (let i = 0; i < month_arr.length; i++) {
        const month_text = month_arr[i];
        const current_month = i + 1;
        const month_user_arr = await CommonModel.getTripAnalyticalReports('monthly', current_year, current_month, 'All');
        month_report_arr.push({ month: month_text, month_trip_arr: month_user_arr });
      }
      for (let i = 2024; i <= current_year; i++) {
        const year_user_arr = await CommonModel.getTripAnalyticalReports('yearly', i, '', 'All');
        year_report_arr.push({ year: i, year_trip_arr: year_user_arr });
      }
      const record = { success: true, msg: languageMessages.msgDataFound, data: { month_report_arr, year_report_arr } };
      return res.json(record);
    } catch (error) {
      console.log("database error key 2:", error);
      const record = { success: false, msg: languageMessages.internalServerError, key: error };
      return res.json(record);
    }
  }
};
// fetch all owners
const FetchAllOwners = async (request, response) => {
  try {
    let fetchUser = await new Promise((resolve, reject) => {
      let fetch = "SELECT um.user_id , um.name,um.f_name,um.l_name, um.email , um.active_flag , um.image , um.dob , um.mobile , um.createtime FROM user_master um  WHERE um.delete_flag = 0 AND um.user_type = 3  ORDER BY um.createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) reject(error);
        else resolve(result)
      })
    });
    if (fetchUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, owner_arr: [] })
    }
    let owner_arr = [];
    for (let data of fetchUser) {
      owner_arr.push({
        user_id: data.user_id,
        name: data.name,
        f_name: data.f_name,
        l_name: data.l_name,
        email: data.email,
        mobile: data.mobile,
        dob: data.dob,
        image: data.image,
        active_flag: data.active_flag,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, owner_arr: owner_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// add owner
const addOwner = async (request, response) => {
  const { f_name, l_name, email, mobile, dob, gender, password, merchant_id, owner_company_name } = request.body;
  try {
    if (!f_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'f_name' })
    }
    if (!l_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'l_name' })
    }
    if (!email) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'email' })
    }
    if (!mobile) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'mobile' })
    }
    if (!merchant_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'merchant_id' })
    }
    if (!owner_company_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'owner_company_name' })
    }
    if (!dob) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'dob' })
    }
    if (!gender) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'gender' })
    }
    if (!password) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'password' })
    }
    const image = request.file ? request.file.filename : null;
    let checkOwner = await new Promise((resolve, reject) => {
      let check = "SELECT user_id , mobile FROM user_master WHERE mobile = ? AND otp_verify = 1 AND delete_flag = 0";
      connection.query(check, [mobile], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkOwner.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.mobileAlreadyExist, key: 'exist' })
    }
    let HashPassword = await hashPassword(password);
    let AddOwner = await new Promise((resolve, reject) => {
      let addOwner = "INSERT INTO user_master (f_name , l_name , name, mobile , email , dob , gender, password ,merchant_id, owner_company_name, image, otp_verify , profile_complete , user_type, createtime , updatetime) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW())";
      let value = [f_name, l_name, (f_name + ' ' + l_name), mobile, email, dob, gender, HashPassword, merchant_id, owner_company_name, image, 1, 1, 3]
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
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '1' })
    } else {
      const title = "Account Created Owner";
      const app_name = "MyBoat";
      const app_logo = "https://meribhiapp.com/2025/my_boat/server/logo/Frame%201707480073.png";
      const mailRes = await mailerAccountOwnerCreate(
        app_name,
        l_name,
        title,
        f_name,
        email,
        password,
        merchant_id,
        owner_company_name,
        app_logo
      );
      if (mailRes.status === "yes") {
        return response.status(200).json({ success: true, msg: languageMessages.ownerAdded });
      } else {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '1', res: mailRes.status })
      }
    }


  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// delete Owner 
const deleteOwner = async (request, response) => {
  const { user_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    let checkUser = await new Promise((resolve, reject) => {
      let check = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND user_id = ?";
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let DeleteQuery = await new Promise((resolve, reject) => {
      let query = "UPDATE user_master SET delete_flag = 1 WHERE user_id = ?";
      connection.query(query, [user_id], async (err, res) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(res);
        }
      })
    });
    if (DeleteQuery.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.OwnerDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// activate and deactivate owner
const activateDeactivateOwner = async (request, response) => {
  let { user_id, flag } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    let checkUser = await new Promise((resolve, reject) => {
      let check = "SELECT user_id, name , email FROM user_master WHERE delete_flag = 0 AND user_id = ?";
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    flag = flag == 1 ? 0 : 1;
    let ActivateDeactivate = await new Promise((resolve, reject) => {
      let check = "UPDATE user_master SET active_flag = ? WHERE user_id = ?";
      connection.query(check, [flag, user_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (ActivateDeactivate.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' })
    }
    const userName = checkUser[0].name;
    const userEmail = checkUser[0].email;
    const newStatusMsg = checkUser[0].active_flag === 1 ? "Deactivated" : "Activated";
    const subject = "Account Info";
    const app_name = "My Boat";
    const app_logo = process.env.LOGO;
    const mailBody = mailBodyActivateDeactivateUser({ userName, newStatusMsg, app_name, app_logo });
    const mailResponse = await ActivateDeactivateMailUser(userEmail, subject, mailBody);
    if (mailResponse.success) {
      return response.status(200).json({ success: true, msg: languageMessages.EmailSent });
    } else {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '1' });
    }
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch owner by Id
const fetchOwnerById = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    let checkUser = await new Promise((resolve, reject) => {
      let check = "SELECT user_id, f_name, l_name ,name, email,mobile, dob, gender , password , image, merchant_id, owner_company_name, createtime  FROM user_master WHERE  user_id = ?";
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    if (checkUser[0].active_flag == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.accountDeactivate })
    }
    let user_arr = [];
    let data = checkUser[0];
    user_arr.push({
      user_id: data.user_id,
      f_name: data.f_name,
      l_name: data.l_name,
      name: data.name,
      email: data.email,
      mobile: data.mobile,
      image: data.image,
      merchant_id: data.merchant_id,
      owner_company_name: data.owner_company_name,
      dob: moment(data.dob).format("DD-MM-YYYY"),
      gender: data.gender,
      createtime: moment(data.createtime).format("DD-MM-YYYY HH:SS A")
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, user_arr: user_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// edit owner details
const editOwner = async (request, response) => {
  let { user_id, f_name, l_name, email, mobile, dob, gender, merchant_id, owner_company_name } = request.body;
  try {
    user_id = decode(user_id);
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    if (!f_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'f_name' })
    }
    if (!l_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'l_name' })
    }
    if (!email) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'email' })
    }
    if (!mobile) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'mobile' })
    }
    if (!dob) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'dob' })
    }
    if (!gender) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'gender' })
    }
    if (!merchant_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'merchant_id' })
    }
    if (!owner_company_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'owner_company_name' })
    }
    let image = request.file ? request.file.filename : null;
    let checkOwner = await new Promise((resolve, reject) => {
      let check = "SELECT user_id , mobile, image FROM user_master WHERE delete_flag = 0 AND user_id = ?";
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
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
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
      return response.status(200).json({ success: false, msg: languageMessages.mobileAlreadyExist, key: 'exist' })
    }
    if (image == null) {
      image = checkOwner[0].image;
    }
    let AddOwner = await new Promise((resolve, reject) => {
      let addOwner = "UPDATE user_master SET f_name = ? , l_name = ? , name = ? , email = ?, dob = ?, gender = ?, merchant_id = ?, owner_company_name = ?, image = ? WHERE user_id = ?";
      let value = [f_name, l_name, (f_name + ' ' + l_name), email, dob, gender, merchant_id, owner_company_name, image, user_id]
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
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '1' })
    }
    return response.status(200).json({ success: true, msg: languageMessages.ownerUpdated });
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch owner related data
const fetchOwnerData = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    const CheckUser = await new Promise((resolve, reject) => {
      const query = "SELECT user_id, active_flag, user_type FROM user_master WHERE user_id = ? AND delete_flag = 0";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    let staff = await fetchOwnerStaff(user_id);
    let boat = await fetchOwnerBoat(user_id);
    let Ids;
    if (CheckUser[0].user_type == 2) {
      Ids = await fetchOwner(user_id)
    }
    if (CheckUser[0].user_type == 3) {
      Ids = await fetchstaffIds(user_id)
    }
    let trips = await fetchOwnerTrips(Ids);
    const ratingPromises = await fetchOwnerTripRatings(trips);
    const Ratings = await Promise.all(ratingPromises);
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, staff: staff, boat: boat, trips: trips, Ratings: Ratings })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch deleted owners
const fetchDeletedOwners = async (request, response) => {
  try {
    let fetchUser = await new Promise((resolve, reject) => {
      let fetch = "SELECT um.user_id,um.f_name,um.l_name,um.name , um.email , um.active_flag , um.image , um.dob , um.mobile , um.createtime, delete_reason FROM user_master um  WHERE um.delete_flag = 1 AND um.user_type = 3  ORDER BY um.createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) reject(error);
        else resolve(result)
      })
    });
    if (fetchUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, owner_arr: [] })
    }
    let owner_arr = [];
    for (let data of fetchUser) {
      owner_arr.push({
        user_id: data.user_id,
        f_name: data.f_name,
        l_name: data.l_name,
        email: data.email,
        mobile: data.mobile,
        dob: data.dob,
        image: data.image,
        delete_reason: data.delete_reason,
        active_flag: data.active_flag,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, owner_arr: owner_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch all staff
const fetchAllStaff = async (request, response) => {
  try {
    let fetchAllStaff = await new Promise((resolve, reject) => {
      let fetch = "SELECT um.user_id , um.name,um.f_name,um.l_name,um.staff_id, um.mobile , um.email , um.active_flag , um.image ,um.createtime, um1.l_name AS owner_name FROM user_master um LEFT JOIN user_master um1 ON um.owner_id=um1.user_id WHERE um.delete_flag = 0 AND um.user_type = 2 ORDER BY um.user_id  desc";
      connection.query(fetch, async (error, response) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(response);
        }
      })
    });
    if (fetchAllStaff.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, staff_arr: [] })
    }
    let staff_arr = [];
    for (let data of fetchAllStaff) {
      staff_arr.push({
        user_id: data.user_id,
        name: data.name,
        f_name: data.f_name,
        l_name: data.l_name,
        image: data.staff_id,
        email: data.email,
        mobile: data.mobile,
        active_flag: data.active_flag,
        owner_name: data.owner_name,
        createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, staff_arr: staff_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch all deleted staff
const fetchDeletedStaff = async (request, response) => {
  try {
    let fetchAllStaff = await new Promise((resolve, reject) => {
      let fetch = "SELECT um.user_id ,um.f_name,um.l_name, um.name , um.mobile , um.email , um.active_flag , um.image ,um.createtime,um.delete_reason, um1.l_name AS owner_name FROM user_master um LEFT JOIN user_master um1 ON um.owner_id=um1.user_id WHERE um.delete_flag = 1 AND um.user_type = 2";
      connection.query(fetch, async (error, response) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(response);
        }
      })
    });
    if (fetchAllStaff.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, staff_arr: [] })
    }
    let staff_arr = [];
    for (let data of fetchAllStaff) {
      staff_arr.push({
        user_id: data.user_id,
        f_name: data.f_name,
        l_name: data.l_name,
        image: data.image,
        email: data.email,
        mobile: data.mobile,
        delete_reason: data.delete_reason,
        active_flag: data.active_flag,
        owner_name: data.owner_name,
        createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, staff_arr: staff_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// API for view staff by id 
const viewStaffById = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    let checkUser = await new Promise((resolve, reject) => {
      // let check = "SELECT um.user_id , um.name , um.mobile , um.email , um.active_flag , um.image, um.staff_id ,um.createtime,um.view_home, um.manage_home, um.view_my_add, um.manage_my_add, um.chat, um.view_unavailability, um.manage_unavailability, um.view_my_wallet, um.view_history, cm.country_name, ccm.city_name, rm.role_english, um1.name AS owner_name FROM user_master um LEFT JOIN user_master um1 ON um.owner_id=um1.user_id LEFT JOIN country_master cm ON um.country_id=cm.country_id LEFT JOIN city_master ccm ON um.city_id= ccm.city_id JOIN role_master rm ON um.role_id = rm.role_id WHERE  um.user_id = ?";
      let check = "SELECT um.user_id, um.name,um.f_name,um.l_name, um.mobile, um.email, um.active_flag, um.image, um.staff_id, um.createtime, um.view_home, um.manage_home, um.view_my_add, um.manage_my_add, um.chat, um.view_unavailability, um.manage_unavailability, um.view_my_wallet, um.view_history, cm.country_name, ccm.city_name, rm.role_english, um1.l_name AS owner_name FROM user_master um LEFT JOIN user_master um1 ON um.owner_id = um1.user_id LEFT JOIN country_master cm ON um.country_id = cm.country_id LEFT JOIN city_master ccm ON um.city_id = ccm.city_id LEFT JOIN role_master rm ON um.role_id = rm.role_id WHERE um.user_id = ?;"
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    if (checkUser[0].active_flag == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.accountDeactivate })
    }
    let staff_arr = [];
    let data = checkUser[0];
    staff_arr.push({
      user_id: data.user_id,
      name: data.name,
      image: data.image,
      email: data.email,
      f_name: data.f_name,
      l_name: data.l_name,
      mobile: data.mobile,
      country_name: data.country_name,
      city_name: data.city_name,
      role_english: data.role_english,
      staff_id: data.staff_id,
      owner_name: data.owner_name,
      view_home: data.view_home,
      manage_home: data.manage_home,
      view_my_add: data.view_my_add,
      manage_my_add: data.manage_my_add,
      chat: data.chat,
      view_unavailability: data.view_unavailability,
      manage_unavailability: data.manage_unavailability,
      view_history: data.view_history,
      view_my_wallet: data.view_my_wallet,
      createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A"),
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, staff_arr: staff_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch staff added trips and unavailaility
const fetchStaffData = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    let staffTrips = await fetchStaffTrips(user_id);
    let unavailability = await fetchStaffUnavailability(user_id);
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, staffTrips: staffTrips, unavailability: unavailability })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch all roles
const fetchAllRole = async (request, response) => {
  try {
    const fetchRole = await new Promise((resolve, reject) => {
      let query = "SELECT `role_id`, `role_english`, `role_arabic`, `role_french`, `role_italian`, `role_korean`, `createtime` FROM `role_master` WHERE delete_flag = 0 ORDER BY role_id DESC";
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetchRole.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, role_arr: [] })
    }
    let role_arr = []
    for (let data of fetchRole) {
      role_arr.push({
        role_id: data.role_id,
        role_english: data.role_english,
        role_arabic: data.role_arabic,
        role_french: data.role_french,
        role_italian: data.role_italian,
        role_korean: data.role_korean,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, role_arr: role_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch role by Id 
const fetchRoleById = async (request, response) => {
  let { role_id } = request.query;
  if (!role_id) {
    return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'role_id' })
  }
  role_id = decode(role_id)
  try {
    const fetchRole = await new Promise((resolve, reject) => {
      let query = "SELECT `role_id`, `role_english`, `role_arabic`, `role_french`, `role_italian`, `role_korean`, `createtime` FROM `role_master` WHERE delete_flag = 0 AND role_id = ?";
      connection.query(query, [role_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetchRole.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, role_arr: [] })
    }
    let role_arr = []
    let data = fetchRole[0];
    role_arr.push({
      role_id: data.role_id,
      role_english: data.role_english,
      role_arabic: data.role_arabic,
      role_french: data.role_french,
      role_italian: data.role_italian,
      role_korean: data.role_korean,
      createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, role_arr: role_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// add role
const addRole = async (request, response) => {
  const { role_english, role_arabic, role_french, role_italian, role_korean } = request.body;
  try {
    if (!role_english || !role_arabic || !role_french || !role_italian || !role_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: !role_english ? 'role english' : !role_italian ? ' role arabic' : !role_french ? 'role french' : !role_italian ? 'role italian' : 'role korean' })
    }
    // let check role exist in database or not
    let checkRole = await new Promise((resolve, reject) => {
      let check = "SELECT role_id , role_english FROM role_master WHERE role_english = ? AND delete_flag = 0";
      connection.query(check, [role_english], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkRole.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let Insert = await new Promise((resolve, reject) => {
      let InsertQuery = "INSERT INTO role_master (role_english , role_arabic , role_french , role_italian , role_korean, createtime , updatetime) VALUES (?,?,?,?,?,NOW(),NOW())";
      connection.query(InsertQuery, [role_english, role_arabic, role_french, role_italian, role_korean], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (Insert.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.RoleAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// delete role
const deleteRole = async (request, response) => {
  const { role_id } = request.body;
  try {
    if (!role_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'role_id' })
    }
    // let check role exist in database or not
    let checkRole = await new Promise((resolve, reject) => {
      let check = "SELECT role_id , role_english FROM role_master WHERE role_id = ? AND delete_flag = 0";
      connection.query(check, [role_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkRole.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let Delete = await new Promise((resolve, reject) => {
      let DeleteQuery = "UPDATE role_master SET delete_flag = 1 WHERE role_id = ?";
      connection.query(DeleteQuery, [role_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (Delete.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.RoleDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// Edit role
const editRole = async (request, response) => {
  let { role_id, role_english, role_arabic, role_french, role_italian, role_korean } = request.body;
  try {
    if (!role_id || !role_english || !role_arabic || !role_french || !role_italian || !role_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: !role_id ? 'role_id' : !role_english ? 'role english' : !role_italian ? ' role arabic' : !role_french ? 'role french' : !role_italian ? 'role italian' : 'role korean' })
    }
    role_id = decode(role_id);
    // let check role exist in database or not
    let checkRole = await new Promise((resolve, reject) => {
      let check = "SELECT role_id , role_english FROM role_master WHERE role_english = ? AND role_id != ? AND delete_flag = 0";
      connection.query(check, [role_english, role_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkRole.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let Update = await new Promise((resolve, reject) => {
      let UpdateQuery = "UPDATE role_master SET role_english=?, role_arabic=?, role_french=?, role_italian=?, role_korean =? WHERE role_id = ?";
      connection.query(UpdateQuery, [role_english, role_arabic, role_french, role_italian, role_korean, role_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (Update.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.RoleUpdated })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch all banner
const fetchBanner = async (request, response) => {
  try {
    let fetchBanner = await new Promise((resolve, reject) => {
      let fetch = "SELECT banner_id , link , image, start_date , end_date, createtime FROM banner_master WHERE delete_flag = 0 ORDER BY createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (fetchBanner.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, banner_arr: [] })
    }
    let banner_arr = [];
    for (let data of fetchBanner) {
      banner_arr.push({
        banner_id: data.banner_id,
        link: data.link,
        image: data.image,
        start_date: moment(data.start_date).format("DD-MM-YYYY"),
        end_date: moment(data.end_date).format("DD-MM-YYYY"),
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, banner_arr: banner_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// add banner
const addBanner = async (request, response) => {
  const { link } = request.body;
  try {
    if (!link) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'link' })
    }
    let image = request.file ? request.file.filename : null;
    let addBanner = await new Promise((resolve, reject) => {
      let addQuery = "INSERT INTO banner_master (link , image , createtime , updatetime) VALUES (?,?,NOW(), NOW())";
      connection.query(addQuery, [link, image], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (addBanner.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.bannerAdded })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// edit banner
const editBanner = async (request, response) => {
  const { banner_id, link } = request.body;
  try {
    if (!banner_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'banner_id' })
    }
    if (!link) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'link' })
    }
    let image = request.file ? request.file.filename : null;
    let checkBanner = await new Promise((resolve, reject) => {
      let addQuery = "SELECT banner_id , image FROM banner_master WHERE delete_flag = 0 AND banner_id = ?";
      connection.query(addQuery, [banner_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result[0])
        }
      })
    });
    if (image == null) {
      image = checkBanner.image;
    }
    let addBanner = await new Promise((resolve, reject) => {
      let addQuery = "UPDATE banner_master SET link = ?, image = ? , updatetime = NOW() WHERE banner_id = ?";
      connection.query(addQuery, [link, image, banner_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (addBanner.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.bannerEdited })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// delete banner API
const deleteBanner = async (request, response) => {
  const { banner_id } = request.body;
  try {
    if (!banner_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'banner_id' })
    }
    let checkBanner = await new Promise((resolve, reject) => {
      let check = "SELECT banner_id FROM banner_master WHERE delete_flag = 0 AND banner_id = ?";
      connection.query(check, [banner_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkBanner.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let DeleteBanner = await new Promise((resolve, reject) => {
      let addQuery = "UPDATE banner_master SET delete_flag = 1 WHERE banner_id = ?";
      connection.query(addQuery, [banner_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (DeleteBanner.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.bannerDeleted })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch all country
const fetchCountry = async (request, response) => {
  try {
    let fetchCountry = await new Promise((resolve, reject) => {
      let fetch = "SELECT country_id, country_name , createtime FROM country_master WHERE delete_flag = 0 ORDER BY createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetchCountry.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, country_arr: [] })
    }
    let country_arr = [];
    for (let data of fetchCountry) {
      country_arr.push({
        country_id: data.country_id,
        country_name: data.country_name,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, country_arr: country_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// add country
const addCountry = async (request, response) => {
  const { country_name } = request.body;
  try {
    if (!country_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'country_name' })
    }
    let CheckCountry = await new Promise((resolve, reject) => {
      let fetch = "SELECT country_id, country_name , createtime FROM country_master WHERE country_name = ? AND  delete_flag = 0";
      connection.query(fetch, [country_name], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (CheckCountry.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let AddCountry = await new Promise((resolve, reject) => {
      let addQuery = "INSERT INTO country_master (country_name , createtime , updatetime) VALUES (?,NOW(), NOW())";
      connection.query(addQuery, [country_name], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (AddCountry.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.countryAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// edit country API
const editCountry = async (request, response) => {
  const { country_id, country_name } = request.body;
  try {
    let CheckCountry = await new Promise((resolve, reject) => {
      let Query = "SELECT country_id FROM country_master WHERE country_id = ? AND delete_flag = 0";
      connection.query(Query, [country_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CheckCountry.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let CheckCountryExist = await new Promise((resolve, reject) => {
      let Query = "SELECT country_id FROM country_master WHERE country_name = ? AND country_id != ? AND delete_flag = 0";
      connection.query(Query, [country_name, country_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CheckCountryExist.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let CountryUpdate = await new Promise((resolve, reject) => {
      let updateQuery = "UPDATE country_master SET country_name = ? , updatetime = NOW() WHERE country_id = ?";
      connection.query(updateQuery, [country_name, country_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CountryUpdate.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' })
    }
    return response.status(200).json({ success: true, msg: languageMessages.countryUpdated })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// delete country API
const deleteCountry = async (request, response) => {
  const { country_id } = request.body;
  try {
    if (!country_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'country_id' })
    }
    let CheckCountry = await new Promise((resolve, reject) => {
      let Query = "SELECT country_id FROM country_master WHERE country_id = ? AND delete_flag = 0";
      connection.query(Query, [country_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CheckCountry.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let CountryUpdate = await new Promise((resolve, reject) => {
      let updateQuery = "UPDATE country_master SET delete_flag = 1 , updatetime = NOW() WHERE country_id = ?";
      connection.query(updateQuery, [country_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CountryUpdate.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' })
    }
    await new Promise((resolve, reject) => {
      let updateQuery = "UPDATE city_master SET delete_flag = 1 , updatetime = NOW() WHERE country_id = ?";
      connection.query(updateQuery, [country_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    return response.status(200).json({ success: true, msg: languageMessages.countryDeleted })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch city list
const fetchCityList = async (request, response) => {
  try {
    let fetchCity = await new Promise((resolve, reject) => {
      let query = "SELECT ccm.city_id , ccm.country_id, ccm.city_name , ccm.city_name_arabic, ccm.createtime , cm.country_name FROM city_master ccm JOIN country_master cm ON ccm.country_id = cm.country_id WHERE ccm.delete_flag = 0 ORDER BY ccm.createtime DESC";
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    let city_arr = [];
    if (fetchCity.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, city_arr: [] })
    }
    for (let data of fetchCity) {
      city_arr.push({
        city_id: data.city_id,
        country_id: data.country_id,
        country_name: data.country_name,
        city_name_arabic: data.city_name_arabic,
        city_name: data.city_name,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataNotFound, city_arr: city_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}

const fetchCityListTrip = async (request, response) => {
  const { country_id } = request.query;
  try {
    let fetchCity = await new Promise((resolve, reject) => {
      let query = "SELECT ccm.city_id , ccm.country_id, ccm.city_name , ccm.createtime , cm.country_name FROM city_master ccm JOIN country_master cm ON ccm.country_id = cm.country_id WHERE ccm.delete_flag = 0 AND ccm.country_id = ? ORDER BY ccm.createtime DESC";
      connection.query(query, [country_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    let city_arr = [];
    if (fetchCity.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, city_arr: [] })
    }
    for (let data of fetchCity) {
      city_arr.push({
        city_id: data.city_id,
        country_id: data.country_id,
        country_name: data.country_name,
        city_name: data.city_name,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataNotFound, city_arr: city_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// API for add city
const addCity = async (request, response) => {
  const { country_id, city_name, city_name_arabic } = request.body;
  try {
    if (!country_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'country_id' })
    }
    if (!city_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'city_name' })
    }
    if (!city_name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'city_name_arabic' })
    }
    let CheckCountryCity = await new Promise((resolve, reject) => {
      let fetch = "SELECT city_id FROM city_master WHERE country_id = ? AND city_name = ? AND  delete_flag = 0";
      connection.query(fetch, [country_id, city_name], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (CheckCountryCity.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let AddCountryCity = await new Promise((resolve, reject) => {
      let addQuery = "INSERT INTO city_master (country_id, city_name , city_name_arabic, createtime , updatetime) VALUES (?,?,?,NOW(), NOW())";
      connection.query(addQuery, [country_id, city_name, city_name_arabic], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (AddCountryCity.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.CityAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// edit city
const editCity = async (request, response) => {
  const { city_id, country_id, city_name, city_name_arabic } = request.body;
  try {
    let CheckCity = await new Promise((resolve, reject) => {
      let Query = "SELECT city_id FROM city_master WHERE city_id = ? AND delete_flag = 0";
      connection.query(Query, [city_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CheckCity.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let CheckCityExist = await new Promise((resolve, reject) => {
      let Query = "SELECT city_id FROM city_master WHERE country_id = ? AND city_name = ? AND city_id != ?";
      connection.query(Query, [country_id, city_name, city_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CheckCityExist.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let CityUpdate = await new Promise((resolve, reject) => {
      let updateQuery = "UPDATE city_master SET country_id = ? , city_name = ?, city_name_arabic = ?, updatetime = NOW() WHERE city_id = ?";
      connection.query(updateQuery, [country_id, city_name, city_name_arabic, city_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CityUpdate.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' })
    }
    return response.status(200).json({ success: true, msg: languageMessages.cityUpdated })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// delete city API
const deleteCity = async (request, response) => {
  const { city_id } = request.body;
  try {
    if (!city_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'city_id' })
    }
    let CheckCity = await new Promise((resolve, reject) => {
      let Query = "SELECT city_id FROM city_master WHERE city_id = ? AND delete_flag = 0";
      connection.query(Query, [city_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CheckCity.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let CityUpdate = await new Promise((resolve, reject) => {
      let updateQuery = "UPDATE city_master SET delete_flag = 1 , updatetime = NOW() WHERE city_id = ?";
      connection.query(updateQuery, [city_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (CityUpdate.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' })
    }
    return response.status(200).json({ success: true, msg: languageMessages.cityDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch trip type
const fetchTripType = async (request, response) => {
  try {
    let fetchTripType = await new Promise((resolve, reject) => {
      let Query = "SELECT trip_type_id , name_english , name_arabic, name_french, name_italian , name_korean, createtime FROM trip_type_master WHERE delete_flag = 0 ORDER BY createtime DESC";
      connection.query(Query, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (fetchTripType.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, trip_type_arr: [] })
    }
    let trip_type_arr = [];
    for (let data of fetchTripType) {
      trip_type_arr.push({
        trip_type_id: data.trip_type_id,
        name_english: data.name_english,
        name_arabic: data.name_arabic,
        name_french: data.name_french,
        name_italian: data.name_italian,
        name_korean: data.name_korean,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, trip_type_arr: trip_type_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch trip type by id
const fetchTripTypeById = async (request, response) => {
  let { trip_type_id } = request.query;
  if (!trip_type_id) {
    return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_type_id' })
  }
  trip_type_id = decode(trip_type_id);
  try {
    let fetchTripType = await new Promise((resolve, reject) => {
      let Query = "SELECT trip_type_id , name_english , name_arabic, name_french, name_italian , name_korean, createtime FROM trip_type_master WHERE delete_flag = 0 AND trip_type_id = ?";
      connection.query(Query, [trip_type_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (fetchTripType.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, trip_type_arr: [] })
    }
    let trip_type_arr = [];
    let data = fetchTripType[0];
    trip_type_arr.push({
      trip_type_id: data.trip_type_id,
      name_english: data.name_english,
      name_arabic: data.name_arabic,
      name_french: data.name_french,
      name_italian: data.name_italian,
      name_korean: data.name_korean,
      createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, trip_type_arr: trip_type_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// API for add trip type
const addTripType = async (request, response) => {
  const { name_english, name_arabic, name_french, name_italian, name_korean } = request.body;
  try {
    if (!name_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_english' })
    }
    if (!name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_arabic' })
    }
    if (!name_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_french' })
    }
    if (!name_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_italian' })
    }
    if (!name_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_korean' })
    }
    let checkName = await new Promise((resolve, reject) => {
      let check = "SELECT trip_type_id FROM trip_type_master WHERE name_english = ? AND delete_flag = 0";
      connection.query(check, [name_english], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    })
    if (checkName.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let addTripType = await new Promise((resolve, reject) => {
      let Query = "INSERT INTO trip_type_master (name_english , name_arabic , name_french , name_italian , name_korean , createtime , updatetime) VALUES (?,?,?,?,?,NOW(),NOW())";
      connection.query(Query, [name_english, name_arabic, name_french, name_italian, name_korean], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (addTripType.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.triptypeAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// edit trip type
const editTripType = async (request, response) => {
  let { trip_type_id, name_english, name_arabic, name_french, name_italian, name_korean } = request.body;
  try {
    if (!trip_type_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_type_id' })
    }
    if (!name_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_english' })
    }
    if (!name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_arabic' })
    }
    if (!name_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_french' })
    }
    if (!name_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_italian' })
    }
    if (!name_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name_korean' })
    }
    trip_type_id = decode(trip_type_id);
    let checkName = await new Promise((resolve, reject) => {
      let check = "SELECT trip_type_id FROM trip_type_master WHERE name_english = ? AND trip_type_id != ? AND delete_flag = 0";
      connection.query(check, [name_english, trip_type_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    })
    if (checkName.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let updateTripType = await new Promise((resolve, reject) => {
      let Query = "UPDATE trip_type_master SET name_english = ? , name_arabic = ? , name_french = ? , name_italian = ? , name_korean = ? , updatetime = NOW() WHERE trip_type_id = ?";
      connection.query(Query, [name_english, name_arabic, name_french, name_italian, name_korean, trip_type_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    })
    if (updateTripType.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.triptypeUpdated })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// delete trip type API 
const deleteTripType = async (request, response) => {
  const { trip_type_id } = request.body;
  try {
    if (!trip_type_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_type_id' })
    }
    let checkTrip = await new Promise((resolve, reject) => {
      let Query = "SELECT trip_type_id FROM trip_type_master WHERE trip_type_id = ? AND delete_flag = 0";
      connection.query(Query, [trip_type_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkTrip.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let deleteTrip = await new Promise((resolve, reject) => {
      let Query = "UPDATE trip_type_master SET delete_flag = 1 , updatetime = NOW() WHERE trip_type_id = ?";
      connection.query(Query, [trip_type_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (deleteTrip.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.tripTypeDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
//  add coupon code 
const addCouponCode = async (request, response) => {
  const { coupon_code, start_date, end_date } = request.body;
  try {
    if (!coupon_code) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'coupon_code' })
    }
    if (!start_date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'start_date' })
    }
    if (!end_date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'end_date' })
    }
    let checkCoupon = await new Promise((resolve, reject) => {
      let check = "SELECT coupon_id FROM coupon_master WHERE coupon_code = ? AND delete_flag = 0";
      connection.query(check, [coupon_code], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    })
    if (checkCoupon.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let addCoupon = await new Promise((resolve, reject) => {
      let Query = "INSERT INTO coupon_master (coupon_code ,start_date,end_date, createtime , updatetime) VALUES (?,?,?,NOW(), NOW())";
      connection.query(Query, [coupon_code, start_date, end_date], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (addCoupon.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.couponAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
const editCouponCode = async (request, response) => {
  const { coupon_code, start_date, end_date, coupon_id } = request.body;
  try {
    if (!coupon_code) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'coupon_code' })
    }
    if (!coupon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'coupon_id' })
    }
    if (!start_date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'start_date' })
    }
    if (!end_date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'end_date' })
    }
    let editCoupon = await new Promise((resolve, reject) => {
      let Query = "UPDATE coupon_master SET coupon_code= ?,start_date = ?,end_date = ?, updatetime = NOW() WHERE coupon_id = ? AND delete_flag = 0";
      connection.query(Query, [coupon_code, start_date, end_date, coupon_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (editCoupon.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.couponUpdated })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch all trips 
const fetchAllTrips = async (request, response) => {
  try {
    let fetchTrip = await new Promise((resolve, reject) => {
      let Query = `SELECT tm.trip_id, tm.random_id,tm.pickup_point, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english,
                   tm.trip_date, tm.dates, bm.boat_name_english 
            FROM trip_master tm 
            JOIN boat_master bm ON tm.boat_id = bm.boat_id 
            WHERE tm.delete_flag = 0 ORDER BY tm.createtime DESC`;
      connection.query(Query, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetchTrip.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, trip_arr: [] })
    }
    let trip_arr = [];
    for (let data of fetchTrip) {
      trip_arr.push({
        trip_id: data.trip_id,
        random_id: data.random_id,
        // trip_name_english: data.trip_name_english,
        price_per_hour: data.price_per_hour,
        trip_image: data.trip_image,
        captain_name_english: data.captain_name_english,
        pickup_point: data.pickup_point,
        // destination_english: data.destination_english,
        boat_name_english: data.boat_name_english,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, trip_arr: trip_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch trip by Id
const fetchTripById = async (request, response) => {
  let { trip_id } = request.query;
  try {
    if (!trip_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_id' })
    }
    trip_id = decode(trip_id)
    let fetchTrip = await new Promise((resolve, reject) => {
      let Query = `SELECT tm.trip_id, tm.random_id, tm.trip_name_english, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english,tm.captain_name_arabic,tm.advertisement_type, tm.contact_number, tm.gender, tm.country_id, tm.city_id, tm.trip_type_id,tm.pickup_point,tm.max_people, tm.description_english,tm.description_arabic,tm.coupon_discount, tm.discount, tm.trip_time, tm.from_time, tm.to_time, tm.minimum_hours, tm.idle_hours, tm.free_to_cancel,cm.country_name, ccm.city_name, ttm.name_english,
                   tm.trip_date, tm.dates, bm.boat_name_english 
            FROM trip_master tm 
            JOIN boat_master bm ON tm.boat_id = bm.boat_id  JOIN country_master cm ON tm.country_id=cm.country_id JOIN city_master ccm ON tm.city_id=ccm.city_id JOIN trip_type_master ttm ON tm.trip_type_id=ttm.trip_type_id
            WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
      connection.query(Query, [trip_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetchTrip.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, trip_arr: [] })
    }
    const trip_images = await fetchAllTripImages(trip_id)
    let trip_arr = [];
    let data = fetchTrip[0]
    trip_arr.push({
      trip_id: data.trip_id,
      random_id: data.random_id,
      trip_name_english: data.trip_name_english,
      price_per_hour: data.price_per_hour,
      trip_image: data.trip_image,
      captain_name_english: data.captain_name_english,
      captain_name_arabic: data.captain_name_arabic,
      destination_english: data.destination_english,
      advertisement_type: data.advertisement_type,
      contact_number: data.contact_number,
      gender: data.gender,
      gender_lable: (data.gender == 0) ? "Male" : (data.gender == 1) ? "Female" : "Other",
      country: data.country_name,
      city: data.city_name,
      trip_type_id: data.trip_type_id,
      trip_type_name: data.name_english,
      pickup_point: data.pickup_point,
      max_people: data.max_people,
      description_english: data.description_english,
      description_arabic: data.description_arabic,
      coupon_discount: data.coupon_discount,
      discount: data.discount,
      trip_time: data.trip_time,
      from_time: data.from_time,
      to_time: data.to_time,
      minimum_hours: data.minimum_hours,
      idle_hours: data.idle_hours,
      free_to_cancel: data.free_to_cancel,
      trip_date: data.trip_date,
      dates: data.dates,
      boat_name_english: data.boat_name_english,
      createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      trip_images: trip_images
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataNotFound, trip_arr: trip_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch trip items  by Id
const fetchTripItemsById = async (request, response) => {
  let { trip_id } = request.query;
  try {
    if (!trip_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_id' })
    }
    trip_id = decode(trip_id)
    let fetchAllItems = await new Promise((resolve, reject) => {
      let Query = "SELECT trip_item_id, type, item_id, quantity, price,checked FROM trip_item_master WHERE trip_id = ? AND delete_flag = 0";
      connection.query(Query, [trip_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    })
    // return response.json(fetchAllItems)
    // if (fetchAllItems.length == 0) {
    //   return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, item_arr: [] })
    // }
    let FoodItems = [];
    let EquipmentItems = [];
    let activity = [];
    let destination = [];
    for (let data of fetchAllItems) {
      if (data.type == 0) {
        let foodEquipment = await fetchEquipment(data.item_id);
        EquipmentItems.push({
          ...foodEquipment,
          // quantity: data.quantity,
          price: data.price,
          checked: data.checked,
          checked_lable: (data.checked == 0) ? "Not checked" : "checked"
        });
      }
      if (data.type == 1) {
        let foodItem = await fetchFood(data.item_id);
        FoodItems.push({
          ...foodItem,
          // quantity: data.quantity,
          price: data.price,
          checked: data.checked,
          checked_lable: (data.checked == 0) ? "Not checked" : "checked"
        });
      }
      if (data.type == 2) {
        let activityItem = await fetchactivityItem(data.item_id);
        activity.push({
          ...activityItem,
          // quantity: data.quantity,
          price: data.price,
          checked: data.checked,
          checked_lable: (data.checked == 0) ? "Not checked" : "checked"
        });
      }
      if (data.type == 3) {
        let destinationItem = await fetchDestinationItem(data.item_id);
        destination.push({
          ...destinationItem,
          checked: data.checked,
          // quantity: data.quantity,
          price: data.price,
          checked: data.checked,
          checked_lable: (data.checked == 0) ? "Not checked" : "checked"
        });
      }
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, FoodItems: FoodItems, EquipmentItems: EquipmentItems, activity: activity, destination: destination })
  }
  catch (error) {
    return response.status(200).json({
      success: false, msg: languageMessages.internalServerError, error: error.message
    })
  }
}
// destination APIs
const getDestinationdetails = async (request, response) => {
  try {
    const fetch = await new Promise((resolve, reject) => {
      let query = "SELECT  destination_id, destination_image, destination_english, destination_arabic, destination_french, destination_italian, destination_korean, createtime FROM destination_master WHERE delete_flag = 0 ORDER BY createtime DESC "
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound });
    }
    let destination_arr = [];
    for (let data of fetch) {
      destination_arr.push({
        destination_id: data.destination_id,
        destination_image: data.destination_image,
        destination_english: data.destination_english,
        destination_arabic: data.destination_arabic,
        destination_french: data.destination_french,
        destination_italian: data.destination_italian,
        destination_korean: data.destination_korean,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, destination_arr: destination_arr })
  } catch (err) {
    return response.status(200).json({
      success: true,
      msg: languageMessages.internalServerError,
      key: "3"
    })
  }
}
// delete destination 
const deleteDestination = async (request, response) => {
  const { destination_id } = request.body;
  try {
    if (!destination_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_id' })
    }
    let checkDestination = await new Promise((resolve, reject) => {
      let Query = "SELECT destination_id FROM destination_master WHERE destination_id = ? AND delete_flag = 0";
      connection.query(Query, [destination_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkDestination.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let deleteDestination = await new Promise((resolve, reject) => {
      let Query = "UPDATE destination_master SET delete_flag = 1 , updatetime = NOW() WHERE destination_id = ?";
      connection.query(Query, [destination_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (deleteDestination.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.destinationDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// Add destination APIs
const addDestination = async (request, response) => {
  const { destination_english, destination_arabic, destination_french, destination_italian, destination_korean } = request.body;
  try {
    if (!destination_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_english' });
    }
    if (!destination_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_arabic' });
    }
    if (!destination_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_french' });
    }
    if (!destination_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_italian' });
    }
    if (!destination_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_korean' });
    }
    const image = request.file ? request.file.filename : null;
    let checkDestination = await new Promise((resolve, reject) => {
      let query = "SELECT destination_id FROM destination_master WHERE destination_english = ? AND delete_flag = 0";
      connection.query(query, [destination_english], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkDestination.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let AddDestination = await new Promise((resolve, reject) => {
      let query = "INSERT INTO destination_master (destination_image, destination_english, destination_arabic, destination_french, destination_italian, destination_korean, createtime, updatetime) VALUES (?,?,?,?,?,?,NOW(), NOW())";
      connection.query(query, [image, destination_english, destination_arabic, destination_french, destination_italian, destination_korean], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (AddDestination.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.destinationAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// function for fetch all food related to trip
async function fetchEquipment(item_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT `equipment_id`, equipment_image, `equipment_english`, `equipment_arabic`, `equipment_french`, `equipment_italian`, `equipment_korean`, `delete_flag`, `createtime` FROM `equipment_master` WHERE equipment_id = ? ";
    connection.query(query, [item_id], async (err, res) => {
      if (err) {
        reject(err)
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        resolve(res[0])
      }
    })
  })
}
// function for fetch all food related to trip
async function fetchFood(item_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT fm.`food_sub_category_id`, fm.`food_category_id`, fm.food_sub_category_image, fm.`food_sub_category_english`, fm.`createtime`, fcm.food_category_english FROM `food_sub_category_master` fm JOIN food_category_master fcm ON fm.food_category_id = fcm.food_category_id WHERE  food_sub_category_id = ? ";
    connection.query(query, [item_id], async (err, res) => {
      if (err) {
        reject(err)
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        resolve(res[0])
      }
    })
  })
}

async function fetchDestinationItem(item_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT destination_id, destination_image, destination_english, destination_arabic, destination_french FROM destination_master WHERE destination_id = ? AND delete_flag = 0";
    connection.query(query, [item_id], async (err, res) => {
      if (err) {
        reject(err)
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        resolve(res[0])
      }
    })
  })
}
// function for fetch all activity related to trip
async function fetchactivityItem(item_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT `activity_id`, `activity_image`, `activity_english`, `activity_arabic`, `activity_french`, `activity_italian`, `activity_korean`, `delete_flag`, `createtime`, `updatetime`, `mysqltime` FROM `activity_master` WHERE activity_id = ?";
    connection.query(query, [item_id], async (err, res) => {
      if (err) {
        reject(err)
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        resolve(res[0])
      }
    })
  })
}
// function for fetch all trip images
async function fetchAllTripImages(trip_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT trip_image_id, image FROM trip_image_master WHERE trip_id = ? AND delete_flag = 0";
    connection.query(query, [trip_id], async (err, res) => {
      if (err) {
        reject(err);
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        resolve(res)
      }
    })
  })
}
// function for fetch staff trips
async function fetchStaffTrips(user_id) {
  return new Promise((resolve, reject) => {
    let query = ` SELECT tm.trip_id, tm.random_id, tm.trip_name_english, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english, dm.destination_english,
                   tm.trip_date, tm.dates, bm.boat_name_english 
            FROM trip_master tm 
            JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN destination_master dm ON tm.destination_id=dm.destination_id
            WHERE tm.delete_flag = 0 AND tm.user_id =${user_id} `;
    connection.query(query, async (err, res) => {
      if (err) {
        reject(err);
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        let result = res.map((item) => ({
          ...item,
          createtime: moment(item.createtime).format("DD-MM-YYYY HH:mm A")
        }));
        resolve(result)
      }
    })
  })
}
// function for fetch staff unavailability
async function fetchStaffUnavailability(user_id) {
  return new Promise((resolve, reject) => {
    let query = `SELECT um.unavailability_id, um.date, um.boat_id, um.type, um.from_time, um.to_time, um.createtime, bm.boat_name_english FROM unavailability_master um JOIN boat_master bm ON um.boat_id=bm.boat_id WHERE um.user_id = ${user_id} ORDER BY um.unavailability_id DESC`;
    connection.query(query, async (err, res) => {
      if (err) {
        reject(err);
      }
      else if (res.length == 0) {
        resolve([])
      }
      else {
        let result = res.map((item) => ({
          ...item,
          // from_time: moment(item.from_time, "HH:mm:ss").format("hh:mm A"),
          // to_time: moment(item.to_time, "HH:mm:ss").format("hh:mm A"),
          from_time: item.from_time,
          to_time: item.to_time,

          date: moment(item.date).format("DD-MM-YYYY"),
          createtime: moment(item.createtime).format("DD-MM-YYYY HH:mm A")
        }));
        resolve(result)
      }
    })
  })
}
// function for fetch owner's staff
async function fetchOwnerStaff(user_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT um.user_id,um.owner_id, um.name, um.f_name, um.l_name, um.mobile ,um.image, um.email,um.staff_id , um.role_id, um.dob, um.createtime, rm.role_english  FROM user_master um JOIN role_master rm ON um.role_id = rm.role_id WHERE um.delete_flag = 0  AND um.owner_id = ? ORDER BY  um.user_id desc";
    connection.query(query, [user_id], async (err, res) => {
      if (err) {
        reject(err);
      }
      else if (res.length == 0) {
        resolve("NA")
      }
      else {
        let result = res.map((item) => ({
          ...item,
          dob: moment(item.dob).format("DD-MM-YYYY"),
          createtime: moment(item.createtime).format("DD-MM-YYYY HH:mm A")
        }));
        resolve(result)
      }
    })
  })
}
// function for fetch owner's trips
async function fetchOwnerTrips(Ids) {
  return new Promise((resolve, reject) => {
    // let query = ` SELECT tm.trip_id, tm.random_id, tm.trip_name_english, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english, dm.destination_english,
    //                tm.trip_date, tm.dates, bm.boat_name_english 
    //         FROM trip_master tm 
    //         JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN destination_master dm ON tm.destination_id=dm.destination_id
    //         WHERE tm.delete_flag = 0 AND (tm.user_id = ${Ids.owner_id} OR tm.user_id IN (${Ids.user_ids}))`;

    let query = ` SELECT tm.trip_id, tm.random_id, tm.trip_name_english, tm.price_per_hour,tm.createtime, tm.trip_image, tm.captain_name_english, 
    tm.trip_date, tm.dates, bm.boat_name_english 
FROM trip_master tm 
JOIN boat_master bm ON tm.boat_id = bm.boat_id 
WHERE tm.delete_flag = 0 AND (tm.user_id = ${Ids.owner_id} OR tm.user_id IN (${Ids.user_ids})) order by tm.trip_id desc`;
    connection.query(query, async (err, res) => {
      if (err) {
        reject(err);
      }
      else if (res.length == 0) {
        resolve('NA')
      }
      else {
        let result = res.map((item) => ({
          ...item,
          createtime: moment(item.createtime).format("DD-MM-YYYY HH:mm A")
        }));
        resolve(result)
      }
    })
  })
}
// fetch owner and their staff ids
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
      if (users.length == 0) {
        return resolve({ owner_id: user_id, user_ids: 0 });
      }
      let owner_id = user_id;
      const user_ids = users.map(user => user.user_id);
      resolve({ owner_id, user_ids });
    });
  });
}
// function for fetch owner's boat
async function fetchOwnerBoat(user_id) {
  return new Promise((resolve, reject) => {
    let query = "SELECT `boat_id`, `user_id`,`boat_brand`, `boat_image`, `boat_name_english`, `boat_registration_number`, `boat_year`, `boat_size`, `boat_capacity`, `cabins`, `toilet`, `createtime` FROM `boat_master` WHERE delete_flag = 0  AND user_id = ? order by boat_id desc";
    connection.query(query, [user_id], async (err, res) => {
      if (err) {
        reject(err);
      }
      else if (res.length == 0) {
        resolve('NA')
      }
      else {
        let result = res.map((item) => ({
          ...item,
          createtime: moment(item.createtime).format("DD-MM-YYYY HH:mm A")
        }));
        resolve(result)
      }
    })
  })
}
// function for fetch owner's trip ratings
async function fetchOwnerTripRatings(trips) {
  return new Promise((resolve, reject) => {
    for (var data of trips) {
      let query = "SELECT rm.`rating_review_id`, rm.`user_id`, rm.`trip_id`, rm.`time`, rm.`clean`, rm.`captain`, rm.`hospitality`, rm.`food`, rm.`equipment`, rm.`entertainment`, rm.`review`, rm.`createtime`, um.name ,tm.trip_name_english FROM `rating_review_master` rm JOIN user_master um ON rm.user_id=um.user_id JOIN trip_master tm ON rm.trip_id=tm.trip_id WHERE rm.delete_flag = 0  AND rm.trip_id = ?";
      connection.query(query, [data.trip_id], async (err, res) => {
        if (err) {
          reject(err);
        }
        else {
          if (res.length > 0) {
            let trip_arr = [];
            res.forEach((item) => {
              trip_arr.push({
                ...item,
                createtime: moment(item.createtime).format("DD-MM-YYYY HH:mm A")
              });
            });
            resolve(trip_arr);
          } else {
            resolve("NA");
          }
        }
      })
    }
  })
}
// function for fetch user count
async function userCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT COUNT(*) AS user_count FROM user_master WHERE delete_flag = 0 AND profile_complete = 1 AND user_type = 1";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        resolve(res.length > 0 ? res[0].user_count : 0)
      }
    })
  })
}
// function for fetch Trip count
async function tripCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT COUNT(*) AS trip_count FROM trip_master WHERE delete_flag = 0 ";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        resolve(res.length > 0 ? res[0].trip_count : 0)
      }
    })
  })
}
// function for fetch owner count
async function OwnerCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT COUNT(*) AS owner_count FROM user_master WHERE delete_flag = 0 AND user_type = 3";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        resolve(res.length > 0 ? res[0].owner_count : 0)
      }
    })
  })
}
// function for fetch staff count
async function StaffCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT COUNT(*) AS staff_count FROM user_master WHERE delete_flag = 0 AND user_type = 2";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        resolve(res.length > 0 ? res[0].staff_count : 0)
      }
    })
  })
}
// function for fetch Boat count
async function BoatCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT COUNT(*) AS boat_count FROM boat_master WHERE delete_flag = 0";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        resolve(res.length > 0 ? res[0].boat_count : 0)
      }
    })
  })
}
// function for fetch Contact us count
async function ContactCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT COUNT(*) AS contact_count FROM contact_us_master WHERE delete_flag = 0";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        resolve(res.length > 0 ? res[0].contact_count : 0)
      }
    })
  })
}
//function for fetch Earning Count
async function EarningCount() {
  return new Promise((resolve, reject) => {
    let count = "SELECT total_amount FROM trip_booking_master WHERE delete_flag = 0";
    connection.query(count, async (err, res) => {
      if (err) {
        reject(err);
      }
      else {
        if (res.length == 0) {
          resolve(0)
        }
        let amount = 0;
        for (let data of res) {
          amount += data.total_amount;
        }
        resolve(amount)
      }
    })
  })
}
const editDestination = async (request, response) => {
  let { destination_id, destination_english, destination_arabic, destination_french, destination_italian, destination_korean } = request.body;
  try {
    if (!destination_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_id' });
    }
    if (!destination_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_english' });
    }
    if (!destination_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_arabic' });
    }
    if (!destination_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_french' });
    }
    if (!destination_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_italian' });
    }
    if (!destination_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'destination_korean' });
    }
    destination_id = decode(destination_id);
    let checkDestinationExist = await new Promise((resolve, reject) => {
      let query = "SELECT destination_id, destination_image FROM destination_master WHERE destination_id = ? AND delete_flag = 0";
      connection.query(query, [destination_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkDestinationExist.length === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: 'not_found' });
    }
    let checkDuplicateDestination = await new Promise((resolve, reject) => {
      let query = "SELECT destination_id FROM destination_master WHERE destination_english = ? AND destination_id != ? AND delete_flag = 0";
      connection.query(query, [destination_english, destination_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkDuplicateDestination.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let image = request.file ? request.file.filename : checkDestinationExist[0].destination_image;
    let updateDestination = await new Promise((resolve, reject) => {
      let query = `
        UPDATE destination_master 
        SET 
          destination_image = ?, 
          destination_english = ?, 
          destination_arabic = ?, 
          destination_french = ?, 
          destination_italian = ?, 
          destination_korean = ?, 
          updatetime = NOW() 
        WHERE destination_id = ?
      `;
      connection.query(
        query,
        [image, destination_english, destination_arabic, destination_french, destination_italian, destination_korean, destination_id],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (updateDestination.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.destinationUpdated });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
const getDestinationdetailsById = async (request, response) => {
  let { destination_id } = request.query;
  try {
    if (!destination_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessages.msg_empty_param,
        key: "Destination_id"
      })
    }
    destination_id = decode(destination_id);
    let checkDestination = await new Promise((resolve, reject) => {
      let check = "SELECT destination_id, destination_english, destination_arabic, destination_french, destination_italian, destination_korean FROM destination_master WHERE destination_id = ? AND delete_flag = 0";
      connection.query(check, [destination_id], async (err, res) => {
        if (err) {
          reject(err)
        }
        else {
          resolve(res)
        }
      })
    });
    if (checkDestination.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let destination_arr = [];
    for (let data of checkDestination) {
      destination_arr.push({
        destination_id: data.destination_id,
        destination_english: data.destination_english,
        destination_arabic: data.destination_arabic,
        destination_french: data.destination_french,
        destination_italian: data.destination_italian,
        destination_korean: data.destination_korean,
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, destination_arr: destination_arr })
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
    });
  }
};
const fetchFoodCategory = async (request, response) => {
  try {
    const fetch = await new Promise((resolve, reject) => {
      let query = "SELECT  food_category_id, food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean, createtime FROM food_category_master WHERE delete_flag = 0 ORDER BY createtime DESC "
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, food_category_arr: [] });
    }
    let food_category_arr = [];
    for (let data of fetch) {
      food_category_arr.push({
        food_category_id: data.food_category_id,
        food_category_english: data.food_category_english,
        food_category_arabic: data.food_category_arabic,
        food_category_french: data.food_category_french,
        food_category_italian: data.food_category_italian,
        food_category_korean: data.food_category_korean,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, food_category_arr: food_category_arr })
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
    });
  }
}
const deleteFoodCategory = async (request, response) => {
  const { food_category_id } = request.body;
  try {
    if (!food_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_id' })
    }
    let checkCategory = await new Promise((resolve, reject) => {
      let Query = "SELECT food_category_id FROM food_category_master WHERE food_category_id = ? AND delete_flag = 0";
      connection.query(Query, [food_category_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkCategory.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let deleteCategory = await new Promise((resolve, reject) => {
      let Query = "UPDATE food_category_master SET delete_flag = 1 , updatetime = NOW() WHERE food_category_id = ?";
      connection.query(Query, [food_category_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (deleteCategory.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.foodCategoryDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// Add Food Category APIs
const addFoodCategory = async (request, response) => {
  const { food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean } = request.body;
  try {
    if (!food_category_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_english' });
    }
    if (!food_category_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_arabic' });
    }
    if (!food_category_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_french' });
    }
    if (!food_category_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_italian' });
    }
    if (!food_category_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_korean' });
    }
    let checkFoodCategory = await new Promise((resolve, reject) => {
      let query = "SELECT food_category_id FROM food_category_master WHERE food_category_english = ? AND delete_flag = 0";
      connection.query(query, [food_category_english], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkFoodCategory.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
    }
    let AddCategory = await new Promise((resolve, reject) => {
      let query = "INSERT INTO food_category_master (food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean, createtime, updatetime) VALUES (?,?,?,?,?,NOW(), NOW())";
      connection.query(query, [food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (AddCategory.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.foodCategoryAdded })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
//Edit Food Category
const editFoodCategory = async (request, response) => {
  let { food_category_id, food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean } = request.body;
  // food_category_id = decode(food_category_id);
  try {
    if (!food_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_id' });
    }
    if (!food_category_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_english' });
    }
    if (!food_category_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_arabic' });
    }
    if (!food_category_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_french' });
    }
    if (!food_category_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_italian' });
    }
    if (!food_category_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_korean' });
    }
    food_category_id = decode(food_category_id);
    let checkCategoryExist = await new Promise((resolve, reject) => {
      let query = "SELECT food_category_id FROM food_category_master WHERE food_category_id = ? AND delete_flag = 0";
      connection.query(query, [food_category_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkCategoryExist.length === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: 'not_found' });
    }
    let checkDuplicateCategory = await new Promise((resolve, reject) => {
      let query = "SELECT food_category_id FROM food_category_master WHERE food_category_english = ? AND food_category_id != ? AND delete_flag = 0";
      connection.query(query, [food_category_english, food_category_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkDuplicateCategory.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let updateCategory = await new Promise((resolve, reject) => {
      let query = `
        UPDATE food_category_master 
        SET 
          food_category_english = ?, 
          food_category_arabic = ?, 
          food_category_french = ?, 
          food_category_italian = ?, 
          food_category_korean = ?, 
          updatetime = NOW() 
        WHERE food_category_id = ?
      `;
      connection.query(
        query,
        [food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean, food_category_id],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (updateCategory.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.categoryUpdated });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
// fetch food category by id
const fetchFoodCategoryById = async (request, response) => {
  let { food_category_id } = request.query;
  try {
    if (!food_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_id' })
    }
    food_category_id = decode(food_category_id)
    const fetch = await new Promise((resolve, reject) => {
      let query = "SELECT  food_category_id, food_category_english, food_category_arabic, food_category_french, food_category_italian, food_category_korean, createtime FROM food_category_master WHERE delete_flag = 0 AND food_category_id = ? "
      connection.query(query, [food_category_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, food_category_arr: [] });
    }
    let food_category_arr = [];
    let data = fetch[0];
    food_category_arr.push({
      food_category_id: data.food_category_id,
      food_category_english: data.food_category_english,
      food_category_arabic: data.food_category_arabic,
      food_category_french: data.food_category_french,
      food_category_italian: data.food_category_italian,
      food_category_korean: data.food_category_korean,
      createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, food_category_arr: food_category_arr })
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
    });
  }
}
// get Food Sub Category details APIs
const getFoodSubCategorydetails = async (request, response) => {
  try {
    const fetch = await new Promise((resolve, reject) => {
      let query = ` 
      SELECT 
    fs.food_sub_category_id, 
    fs.food_sub_category_image, 
    fs.food_sub_category_english, 
    fs.food_sub_category_arabic, 
    fs.food_sub_category_french, 
    fs.food_sub_category_italian, 
    fs.food_sub_category_korean, 
    fs.createtime, 
    fc.food_category_english
FROM food_sub_category_master fs
JOIN food_category_master fc 
ON fs.food_category_id = fc.food_category_id WHERE fs.delete_flag = 0
ORDER BY fs.createtime DESC;
`
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, food_sub_category_arr: [] });
    }
    let food_sub_category_arr = [];
    for (let data of fetch) {
      food_sub_category_arr.push({
        food_sub_category_id: data.food_sub_category_id,
        food_sub_category_image: data.food_sub_category_image,
        food_sub_category_english: data.food_sub_category_english,
        food_sub_category_arabic: data.food_sub_category_arabic,
        food_sub_category_french: data.food_sub_category_french,
        food_sub_category_italian: data.food_sub_category_italian,
        food_sub_category_korean: data.food_sub_category_korean,
        food_category_english: data.food_category_english,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, food_sub_category_arr: food_sub_category_arr })
  } catch (err) {
    return response.status(200).json({
      success: true,
      msg: languageMessages.internalServerError,
      key: "3"
    })
  }
}
const addFoodSubCategory = async (request, response) => {
  const { food_category_id, food_sub_category_english, food_sub_category_arabic, food_sub_category_french, food_sub_category_italian, food_sub_category_korean } = request.body;
  const image = request.file ? request.file.filename : null;
  // return response.json({res: request.body});
  try {
    if (!food_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_id' });
    }
    if (!food_sub_category_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_english' });
    }
    if (!food_sub_category_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_arabic' });
    }
    if (!food_sub_category_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_french' });
    }
    if (!food_sub_category_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_italian' });
    }
    if (!food_sub_category_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_korean' });
    }
    let checkFoodCategory = await new Promise((resolve, reject) => {
      let query = `
        SELECT food_sub_category_id 
        FROM food_sub_category_master 
        WHERE food_sub_category_english = ? AND food_category_id = ? AND delete_flag = 0
      `;
      connection.query(query, [food_sub_category_english, food_category_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkFoodCategory.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let AddCategory = await new Promise((resolve, reject) => {
      let query = `
        INSERT INTO food_sub_category_master 
        (food_category_id, food_sub_category_english, food_sub_category_arabic, food_sub_category_french, food_sub_category_italian, food_sub_category_korean, food_sub_category_image, createtime, updatetime) 
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      connection.query(
        query,
        [food_category_id, food_sub_category_english, food_sub_category_arabic, food_sub_category_french, food_sub_category_italian, food_sub_category_korean, image],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (AddCategory.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.foodSubCategoryAdded });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
const deleteFoodSubCategory = async (request, response) => {
  const { food_sub_category_id } = request.body;
  try {
    if (!food_sub_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_id' })
    }
    let checkCategory = await new Promise((resolve, reject) => {
      let Query = "SELECT food_sub_category_id FROM food_sub_category_master WHERE food_sub_category_id = ? AND delete_flag = 0";
      connection.query(Query, [food_sub_category_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkCategory.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let deleteCategory = await new Promise((resolve, reject) => {
      let Query = "UPDATE food_sub_category_master SET delete_flag = 1 , updatetime = NOW() WHERE food_sub_category_id = ?";
      connection.query(Query, [food_sub_category_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (deleteCategory.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.foodSubCategoryDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// fetch food sub category by Id
const fetchfoodSubCategoryById = async (request, response) => {
  let { food_sub_category_id } = request.query;
  try {
    if (!food_sub_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food-sub-category-id' })
    }
    food_sub_category_id = decode(food_sub_category_id);
    const fetch = await new Promise((resolve, reject) => {
      let query = ` 
      SELECT 
    fs.food_sub_category_id, 
    fs.food_category_id,
    fs.food_sub_category_image, 
    fs.food_sub_category_english, 
    fs.food_sub_category_arabic, 
    fs.food_sub_category_french, 
    fs.food_sub_category_italian, 
    fs.food_sub_category_korean, 
    fs.createtime, 
    fc.food_category_english
FROM food_sub_category_master fs
JOIN food_category_master fc 
ON fs.food_category_id = fc.food_category_id WHERE fs.food_sub_category_id=?
ORDER BY fs.createtime DESC;
`
      connection.query(query, [food_sub_category_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, food_sub_category_arr: [] });
    }
    let food_sub_category_arr = [];
    for (let data of fetch) {
      food_sub_category_arr.push({
        food_sub_category_id: data.food_sub_category_id,
        food_category_id: data.food_category_id,
        food_sub_category_image: data.food_sub_category_image,
        food_sub_category_english: data.food_sub_category_english,
        food_sub_category_arabic: data.food_sub_category_arabic,
        food_sub_category_french: data.food_sub_category_french,
        food_sub_category_italian: data.food_sub_category_italian,
        food_sub_category_korean: data.food_sub_category_korean,
        food_category_english: data.food_category_english,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, food_sub_category_arr: food_sub_category_arr })
  } catch (err) {
    return response.status(200).json({
      success: true,
      msg: languageMessages.internalServerError,
      error: err.message,
      key: "4",
    })
  }
}
// Edit Food Sub-Category 
const editFoodSubCategory = async (request, response) => {
  let { food_sub_category_id, food_category_id, food_sub_category_english, food_sub_category_arabic, food_sub_category_french, food_sub_category_italian, food_sub_category_korean } = request.body;
  try {
    if (!food_sub_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_id' });
    }
    if (!food_category_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_category_id' });
    }
    if (!food_sub_category_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_english' });
    }
    if (!food_sub_category_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_arabic' });
    }
    if (!food_sub_category_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_french' });
    }
    if (!food_sub_category_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_italian' });
    }
    if (!food_sub_category_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'food_sub_category_korean' });
    }
    food_sub_category_id = decode(food_sub_category_id);
    let checkCategoryExist = await new Promise((resolve, reject) => {
      let query = `
        SELECT food_sub_category_id, food_sub_category_image 
        FROM food_sub_category_master 
        WHERE food_sub_category_id = ? AND delete_flag = 0
      `;
      connection.query(query, [food_sub_category_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkCategoryExist.length === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: 'not_found' });
    }
    let image = request.file ? request.file.filename : checkCategoryExist[0].food_sub_category_image;
    let checkDuplicateCategory = await new Promise((resolve, reject) => {
      let query = `
        SELECT food_sub_category_id 
        FROM food_sub_category_master 
        WHERE food_sub_category_english = ? AND food_category_id = ? AND food_sub_category_id != ? AND delete_flag = 0
      `;
      connection.query(query, [food_sub_category_english, food_category_id, food_sub_category_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkDuplicateCategory.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let updateCategory = await new Promise((resolve, reject) => {
      let query = `
        UPDATE food_sub_category_master 
        SET 
          food_category_id = ?, 
          food_sub_category_english = ?, 
          food_sub_category_arabic = ?, 
          food_sub_category_french = ?, 
          food_sub_category_italian = ?, 
          food_sub_category_korean = ?, 
          food_sub_category_image = ?,
          updatetime = NOW() 
        WHERE food_sub_category_id = ?
      `;
      connection.query(
        query,
        [food_category_id, food_sub_category_english, food_sub_category_arabic, food_sub_category_french, food_sub_category_italian, food_sub_category_korean, image, food_sub_category_id],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (updateCategory.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.subcategoryUpdated });
  } catch (error) {
    console.error("Error in editFoodSubCategory:", error);
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
// get equipment details APIs
const getEquipmentdetails = async (request, response) => {
  try {
    const fetch = await new Promise((resolve, reject) => {
      let query = ` 
      SELECT equipment_id, equipment_image, equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, createtime From equipment_master WHERE delete_flag = 0 ORDER by equipment_id DESC; 
`
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, equipment_arr: [] });
    }
    let equipment_arr = [];
    for (let data of fetch) {
      equipment_arr.push({
        equipment_id: data.equipment_id,
        equipment_image: data.equipment_image,
        equipment_english: data.equipment_english,
        equipment_arabic: data.equipment_arabic,
        equipment_french: data.equipment_french,
        equipment_italian: data.equipment_italian,
        equipment_korean: data.equipment_korean,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, equipment_arr: equipment_arr })
  } catch (err) {
    return response.status(200).json({
      success: true,
      msg: languageMessages.internalServerError,
      key: "3",
      error: err.message,
    })
  }
}
// Add Equipment 
const addEquipment = async (request, response) => {
  const { equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean } = request.body;
  const image = request.file ? request.file.filename : null;
  try {
    if (!equipment_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_english' });
    }
    if (!equipment_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_arabic' });
    }
    if (!equipment_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_french' });
    }
    if (!equipment_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_italian' });
    }
    if (!equipment_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_korean' });
    }
    let letcheckequipment = await new Promise((resolve, reject) => {
      let query = `SELECT equipment_id FROM equipment_master WHERE equipment_english = ? AND delete_flag = 0`;
      connection.query(query, [equipment_english], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    })
    if (letcheckequipment.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let addEquipmentNew = await new Promise((resolve, reject) => {
      let query = `
        INSERT INTO equipment_master 
        (equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, equipment_image, createtime, updatetime) 
        VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      connection.query(
        query,
        [equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, image],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (addEquipmentNew.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.equipmentAdded });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      key: "3",
      error: err.message,
    })
  }
}
// Delete Equipment 
const deleteEquipment = async (request, response) => {
  const { equipment_id } = request.body;
  try {
    if (!equipment_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_id' })
    }
    let checkCategory = await new Promise((resolve, reject) => {
      let Query = "SELECT equipment_id FROM equipment_master WHERE equipment_id = ? AND delete_flag = 0";
      connection.query(Query, [equipment_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkCategory.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let deleteEquipment = await new Promise((resolve, reject) => {
      let Query = "UPDATE equipment_master SET delete_flag = 1 , updatetime = NOW() WHERE equipment_id = ?";
      connection.query(Query, [equipment_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (deleteEquipment.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.equipmentDeleted })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// Edit Equipment 
const editEquipment = async (request, response) => {
  let { equipment_id, equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean } = request.body;
  try {
    if (!equipment_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_id' });
    }
    if (!equipment_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_english' });
    }
    if (!equipment_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_arabic' });
    }
    if (!equipment_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_french' });
    }
    if (!equipment_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_italian' });
    }
    if (!equipment_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_korean' });
    }
    equipment_id = decode(equipment_id);
    let checkExist = await new Promise((resolve, reject) => {
      let query = `
        SELECT equipment_id, equipment_image 
        FROM equipment_master 
        WHERE equipment_id = ? AND delete_flag = 0
      `;
      connection.query(query, [equipment_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkExist.length === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: 'not_found' });
    }
    let image = request.file ? request.file.filename : checkExist[0].equipment_image;
    let checkDuplicateEquipment = await new Promise((resolve, reject) => {
      let query = `
        SELECT equipment_id 
        FROM equipment_master 
        WHERE equipment_english = ? AND delete_flag = 0 AND equipment_id != ?
      `;
      connection.query(query, [equipment_english, equipment_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkDuplicateEquipment.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let updateEquipment = await new Promise((resolve, reject) => {
      let query = `
        UPDATE equipment_master 
        SET 
          equipment_english = ?, 
          equipment_arabic = ?, 
          equipment_french = ?, 
          equipment_italian = ?, 
          equipment_korean = ?, 
          equipment_image = ?,
          updatetime = NOW() 
        WHERE equipment_id = ?
      `;
      connection.query(
        query,
        [equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, image, equipment_id],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (updateEquipment.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.updatedEquipment });
  } catch (error) {
    console.error("Error in editFoodSubCategory:", error);
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
// fetch Equipment by id
const fetchEquipmentById = async (request, response) => {
  let { equipment_id } = request.query;
  try {
    if (!equipment_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'equipment_id' })
    }
    equipment_id = decode(equipment_id)
    const fetch = await new Promise((resolve, reject) => {
      let query = "SELECT  equipment_id, equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, createtime FROM equipment_master WHERE delete_flag = 0 AND equipment_id = ? "
      connection.query(query, [equipment_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, equipment_arr: [] });
    }
    let equipment_arr = [];
    let data = fetch[0];
    equipment_arr.push({
      equipment_id: data.equipment_id,
      equipment_english: data.equipment_english,
      equipment_arabic: data.equipment_arabic,
      equipment_french: data.equipment_french,
      equipment_italian: data.equipment_italian,
      equipment_korean: data.equipment_korean,
      createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, equipment_arr: equipment_arr })
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
    });
  }
}
// API for fetch activity details
const fetchActivityDetails = async (request, response) => {
  try {
    const fetch = await new Promise((resolve, reject) => {
      const query = "SELECT activity_id, activity_image, activity_english, activity_arabic, activity_french, activity_italian, activity_korean, createtime FROM activity_master WHERE delete_flag = 0 ORDER BY createtime DESC";
      connection.query(query, async (err, result) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, activity_arr: [] });
    }
    activity_arr = [];
    for (let data of fetch) {
      activity_arr.push({
        activity_id: data.activity_id,
        activity_image: data.activity_image,
        activity_english: data.activity_english,
        activity_arabic: data.activity_arabic,
        activity_french: data.activity_french,
        activity_italian: data.activity_italian,
        activity_korean: data.activity_korean,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, activity_arr: activity_arr });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
      key: "3",
    })
  }
}
// API for delete activity by id
const deleteActivity = async (request, response) => {
  const { activity_id } = request.body;
  try {
    if (!activity_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "Adtivity_id" });
    }
    const checkid = await new Promise((resolve, reject) => {
      const query = "SELECT activity_id from activity_master WHERE delete_flag = 0 AND activity_id = ?";
      connection.query(query, [activity_id], async (err, result) => {
        if (err) {
          reject(err)
        }
        else {
          resolve(result);
        }
      })
    });
    if (checkid.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let deleteactivity = await new Promise((resolve, reject) => {
      const deletequery = "UPDATE activity_master SET delete_flag = 1, updatetime = NOW() WHERE activity_id = ? "
      connection.query(deletequery, [activity_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    })
    if (deleteactivity.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.activityDeleted })
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
      key: "3",
    })
  }
}
// fetch fetchActivityById by id
const fetchActivityById = async (request, response) => {
  let { activity_id } = request.query;
  try {
    if (!activity_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_id' })
    }
    activity_id = decode(activity_id)
    const fetch = await new Promise((resolve, reject) => {
      let query = "SELECT  activity_id, activity_english, activity_arabic, activity_french, activity_italian, activity_korean, createtime FROM activity_master WHERE delete_flag = 0 AND activity_id = ? "
      connection.query(query, [activity_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, activity_arr: [] });
    }
    let activity_arr = [];
    let data = fetch[0];
    activity_arr.push({
      activity_id: data.activity_id,
      activity_english: data.activity_english,
      activity_arabic: data.activity_arabic,
      activity_french: data.activity_french,
      activity_italian: data.activity_italian,
      activity_korean: data.activity_korean,
      createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
    })
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, activity_arr: activity_arr })
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
    });
  }
}
// Add Equipment 
const addActivity = async (request, response) => {
  const { activity_english, activity_arabic, activity_french, activity_italian, activity_korean } = request.body;
  const image = request.file ? request.file.filename : null;
  try {
    if (!activity_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_english' });
    }
    if (!activity_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_arabic' });
    }
    if (!activity_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_french' });
    }
    if (!activity_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_italian' });
    }
    if (!activity_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_korean' });
    }
    let letcheckActivity = await new Promise((resolve, reject) => {
      let query = `SELECT activity_id FROM activity_master WHERE activity_english = ? AND delete_flag = 0`;
      connection.query(query, [activity_english], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    })
    if (letcheckActivity.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let addActivityNew = await new Promise((resolve, reject) => {
      let query = `
        INSERT INTO activity_master 
        (activity_english, activity_arabic, activity_french, activity_italian, activity_korean, activity_image, createtime, updatetime) 
        VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      connection.query(
        query,
        [activity_english, activity_arabic, activity_french, activity_italian, activity_korean, image],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (addActivityNew.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.activityAdded });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      key: "3",
      error: err.message,
    })
  }
}
// Edit editActivity 
const editActivity = async (request, response) => {
  let { activity_id, activity_english, activity_arabic, activity_french, activity_italian, activity_korean } = request.body;
  try {
    if (!activity_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_id' });
    }
    if (!activity_english) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_english' });
    }
    if (!activity_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_arabic' });
    }
    if (!activity_french) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_french' });
    }
    if (!activity_italian) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_italian' });
    }
    if (!activity_korean) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'activity_korean' });
    }
    activity_id = decode(activity_id);
    let checkExist = await new Promise((resolve, reject) => {
      let query = `
        SELECT activity_id, activity_image 
        FROM activity_master 
        WHERE activity_id = ? AND delete_flag = 0
      `;
      connection.query(query, [activity_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkExist.length === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: 'not_found' });
    }
    let image = request.file ? request.file.filename : checkExist[0].activity_image;
    let checkDuplicateActivity = await new Promise((resolve, reject) => {
      let query = `
        SELECT activity_id 
        FROM activity_master 
        WHERE activity_english = ? AND delete_flag = 0 AND activity_id != ?
      `;
      connection.query(query, [activity_english, activity_id], (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (checkDuplicateActivity.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' });
    }
    let updateActivity = await new Promise((resolve, reject) => {
      let query = `
        UPDATE activity_master 
        SET 
          activity_english = ?, 
          activity_arabic = ?, 
          activity_french = ?, 
          activity_italian = ?, 
          activity_korean = ?, 
          activity_image = ?,
          updatetime = NOW() 
        WHERE activity_id = ?
      `;
      connection.query(
        query,
        [activity_english, activity_arabic, activity_french, activity_italian, activity_korean, image, activity_id],
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
    });
    if (updateActivity.affectedRows === 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.updateActivity });
  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
};
// API for fetch commission
const fetchCommission = async (request, response) => {
  try {
    const fetch = await new Promise((resolve, reject) => {
      const query = "SELECT commission_id, commision_percentage FROM commission_master WHERE delete_flag = 0 ORDER BY createtime DESC";
      connection.query(query, async (err, result) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(result);
        }
      })
    });
    if (fetch.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, commission_arr: [] });
    }
    commission_arr = [];
    for (let data of fetch) {
      commission_arr.push({
        commission_id: data.commission_id,
        commision_percentage: data.commision_percentage,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, commission_arr: commission_arr });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
      key: "3",
    })
  }
}
// API for update commission
const updateCommission = async (request, response) => {
  const { commission_id, commision_percentage } = request.body;
  try {
    if (!commission_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'commission_id' });
    }
    if (!commision_percentage) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'commision_percentage' });
    }
    const update = await new Promise((resolve, reject) => {
      let query = "UPDATE commission_master SET commision_percentage = ? WHERE commission_id = ? AND delete_flag = 0";
      connection.query(query, [commision_percentage, commission_id], async (err, result) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(result);
        }
      })
    })
    if (update.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound });
    }
    return response.status(200).json({ success: true, msg: languageMessages.updateCommission, });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: err.message,
      key: "3",
    })
  }
}
// API for fetch earning details
const fetchEarning = async (request, response) => {
  try {
    // Include trip_id in the initial query
    const tripDetails = await new Promise((resolve, reject) => {
      let query = `SELECT tbm.trip_booking_id, tbm.trip_id, tbm.hours, tbm.transaction_id, 
                  tbm.createtime, um.name, tm.random_id, tm.trip_name_english, tm.price_per_hour 
                  FROM trip_booking_master tbm 
                  JOIN user_master um ON tbm.user_id = um.user_id 
                  JOIN trip_master tm ON tm.trip_id = tbm.trip_id 
                  WHERE tbm.delete_flag = 0 
                  ORDER BY tbm.createtime DESC`;
      connection.query(query, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
    if (tripDetails.length === 0) {
      return response.status(404).json({
        success: false,
        msg: languageMessages.msgDataNotFound,
        earning_arr: []
      });
    }
    const fetchCommission = await new Promise((resolve, reject) => {
      let query = "SELECT commission_id, commision_percentage FROM commission_master WHERE delete_flag = 0";
      connection.query(query, (err, result) => {
        if (err) reject(err);
        else resolve(result[0]);
      });
    });
    // Get owner names for all trips at once
    const ownerNames = await new Promise((resolve, reject) => {
      const tripIds = [...new Set(tripDetails.map(t => t.trip_id))];
      let query = `SELECT tbm.trip_id, um.name 
                  FROM trip_booking_master as tbm 
                  JOIN user_master as um ON tbm.user_id = um.user_id 
                  WHERE tbm.trip_id IN (?) AND tbm.delete_flag = 0`;
      connection.query(query, [tripIds], (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
    // Create a map of trip_id to owner name
    const ownerNameMap = {};
    ownerNames.forEach(owner => {
      ownerNameMap[owner.trip_id] = owner.name;
    });
    let earning_arr = tripDetails.map(data => {
      const totalAmount = data.price_per_hour * data.hours;
      const commissionPercent = fetchCommission.commision_percentage;
      const adminCommission = (totalAmount * commissionPercent) / 100;
      return {
        trip_booking_id: data.trip_booking_id,
        name: data.name,
        ownername: ownerNameMap[data.trip_id] || 'Unknown',
        trip_name_english: data.trip_name_english,
        random_id: data.random_id,
        price_per_hour: data.price_per_hour,
        hours: data.hours,
        transaction_id: data.transaction_id,
        commission: commissionPercent,
        admin_commission: adminCommission,
        owner_payment: totalAmount - adminCommission,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      };
    });
    return response.status(200).json({
      success: true,
      msg: languageMessages.msgDataFound,
      earning_arr: earning_arr
    });
  }
  catch (error) {
    console.error("Error in fetchEarning:", error);
    return response.status(500).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message
    });
  }
}
// API for fetch fetchBooking details
const fetchBooking = async (request, response) => {
  try {
    const tripDetails = await new Promise((resolve, reject) => {
      let query = "SELECT tbm.trip_booking_id, tbm.trip_id, tbm.random_booking_id,DATE_FORMAT(tbm.date, '%Y-%m-%d') AS booking_date, tbm.booking_time, tbm.total_amount, tbm.hours, tbm.transaction_id, tbm.createtime, um.name,  tm.trip_name_english, tm.price_per_hour FROM trip_booking_master tbm JOIN user_master um ON tbm.user_id = um.user_id JOIN trip_master tm ON tm.trip_id = tbm.trip_id WHERE tbm.delete_flag = 0 ORDER BY tbm.createtime DESC"
      connection.query(query, (err, result) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(result);
        }
      })
    });
    if (tripDetails.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, booking_arr: [] })
    }
    const tripId = tripDetails[0].trip_id;
    const OwnerName = await new Promise((resolve, reject) => {
      let owner = "SELECT tm.trip_id, um.name FROM trip_master tm JOIN user_master um ON tm.user_id = um.user_id WHERE tm.delete_flag = 0 AND um.user_type = 3 AND tm.trip_id = ?";
      connection.query(owner, [tripId], (err, getname) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(getname);
        }
      })
    })
    if (OwnerName.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, booking_arr: [] })
    }
    let booking_arr = [];
    for (let data of tripDetails) {
      let current_date = moment().format("YYYY-MM-DD")
      let booking_date = data.booking_date;
      let status = 0;
      if (booking_date > current_date) {
        status = 0;
      }
      else if (booking_date == current_date) {
        status = 1;
      }
      else if (booking_date < current_date) {
        status == 2
      }
      booking_arr.push({
        trip_booking_id: data.trip_booking_id,
        name: data.name,
        ownerName: OwnerName[0].name,
        trip_name_english: data.trip_name_english,
        destination_english: "Indore M.P.",
        random_booking_id: data.random_booking_id,
        price_per_hour: data.price_per_hour,
        date: data.booking_date,
        booking_time: data.booking_time,
        total_amount: data.total_amount,
        hours: data.hours,
        transaction_id: data.transaction_id,
        status: status,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, booking_arr: booking_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
// fetch user ratings
const fetchUserRatings = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
    }
    user_id = decode(user_id)
    const fetchRating = await new Promise((resolve, reject) => {
      const sql = "SELECT rrm.rating_review_id,rrm.time, rrm.clean, rrm.captain, rrm.hospitality, rrm.food, rrm.equipment, rrm.entertainment, rrm.review, rrm.createtime, rm.trip_name_english FROM rating_review_master as rrm LEFT JOIN trip_master as rm ON rrm.trip_id = rm.trip_id WHERE rrm.user_id = ? AND rrm.delete_flag = 0 ORDER BY rrm.createtime DESC";
      connection.query(sql, [user_id], async (err, result) => {
        if (err) {
          reject(err);
        }
        else {
          resolve(result);
        }
      })
    })
    if (fetchRating.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: '1', rating_arr: [] });
    }
    let rating_arr = [];
    for (let data of fetchRating) {
      rating_arr.push({
        rating_review_id: data.rating_review_id,
        time: data.time,
        clean: data.clean,
        captain: data.captain,
        hospitality: data.hospitality,
        food: data.food,
        equipment: data.equipment,
        entertainment: data.entertainment,
        review: data.review,
        trip_name_english: data.trip_name_english,
        createtime: moment(data.createtime).format('DD-MM-YYYY HH:MM A'),
      })
    }
    return response.status(200).json({ success: true, msg: "Data Found", key: '1', rating_arr: rating_arr });
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
const getEarningAnalyticalReports = async (req, res) => {
  const data = req.query;
  if (!data) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 1 }
    return res.json(record);
  } else if (!data.action) {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 2 }
    return res.json(record);
  }
  else if (data.action !== 'get_earning_analytics_report') {
    const record = { 'success': false, 'msg': languageMessages.msg_empty_param, 'key': 3 }
    return res.json(record);
  } else {
    try {
      const month_report_arr = [];
      const year_report_arr = [];
      const month_arr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const current_year = new Date().getFullYear();
      for (let i = 0; i < month_arr.length; i++) {
        const month_text = month_arr[i];
        const current_month = i + 1;
        const month_user_arr = await CommonModel.getEarningAnalyticalReportsFunction('monthly', current_year, current_month, 'All');
        month_report_arr.push({ month: month_text, month_trip_arr: month_user_arr });
      }
      for (let i = 2024; i <= current_year; i++) {
        const year_user_arr = await CommonModel.getEarningAnalyticalReportsFunction('yearly', i, '', 'All');
        year_report_arr.push({ year: i, year_trip_arr: year_user_arr });
      }
      const record = { success: true, msg: languageMessages.msgDataFound, data: { month_report_arr, year_report_arr } };
      return res.json(record);
    } catch (error) {
      console.log("database error key 2:", error);
      const record = { success: false, msg: languageMessages.internalServerError, key: error };
      return res.json(record);
    }
  }
};
const UpdateCouponStatus = async (request, response) => {
  try {
    const current_date = moment().format("YYYY-MM-DD");
    let fetchCoupon = `
          SELECT coupon_id, coupon_code, status, start_date, end_date 
          FROM coupon_master 
          WHERE delete_flag = 0 AND end_date <=  current_date`;
    connection.query(fetchCoupon, async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          error: err.message
        });
      }
      if (res.length === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.msgDataNotFound
        });
      }
      let updateQueries = [];
      for (let data of res) {
        let updateQuery;
        const coupon_id = data.coupon_id;
        // const start_date = data.start_date ? moment(data.start_date).format("YYYY-MM-DD") : null;
        // const end_date = data.end_date ? moment(data.end_date).format("YYYY-MM-DD") : null;
        updateQuery = `UPDATE coupon_master SET status = 1 WHERE coupon_id = ?`;
        if (updateQuery) {
          updateQueries.push(new Promise((resolve, reject) => {
            connection.query(updateQuery, [coupon_id], (err1, res1) => {
              if (err1) {
                reject(err1);
              } else {
                resolve(res1.affectedRows);
              }
            });
          }));
        }
      }
      if (updateQueries.length === 0) {
        return response.status(200).json({
          success: true,
          msg: "No coupons needed status updates",
          updatedRecords: 0
        });
      }
      Promise.all(updateQueries)
        .then(results => {
          return response.status(200).json({
            success: true,
            msg: "Coupon statuses updated successfully",
            updatedRecords: results.filter(row => row > 0).length
          });
        })
        .catch(error => {
          return response.status(200).json({
            success: false,
            msg: languageMessages.internalServerError,
            error: error.message
          });
        });
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message
    });
  }
};
// add role
// const addStaffByAdminSide = async (request, response) => {
//   const { user_id,  name , role , email, password, staff_id, permissions } = request.body;
//   try {
//     if (!user_id || !name || !role || !email || !password || !staff_id || !permissions) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: !role_english ? 'role english' : !role_italian ? ' role arabic' : !role_french ? 'role french' : !role_italian ? 'role italian' : 'role korean' })
//     }
//     // let check role exist in database or not
//     let checkRole = await new Promise((resolve, reject) => {
//       let check = "SELECT role_id , role_english FROM role_master WHERE role_english = ? AND delete_flag = 0";
//       connection.query(check, [role_english], async (error, result) => {
//         if (error) {
//           reject(error)
//         }
//         else {
//           resolve(result)
//         }
//       })
//     });
//     if (checkRole.length > 0) {
//       return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, key: 'exist' })
//     }
//     let Insert = await new Promise((resolve, reject) => {
//       let InsertQuery = "INSERT INTO role_master (role_english , role_arabic , role_french , role_italian , role_korean, createtime , updatetime) VALUES (?,?,?,?,?,NOW(),NOW())";
//       connection.query(InsertQuery, [role_english, role_arabic, role_french, role_italian, role_korean], async (error, result) => {
//         if (error) {
//           reject(error);
//         }
//         else {
//           resolve(result)
//         }
//       })
//     });
//     if (Insert.affectedRows == 0) {
//       return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
//     }
//     return response.status(200).json({ success: true, msg: languageMessages.RoleAdded })
//   }
//   catch (error) {
//     return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
//   }
// }
const addStaffByAdminSide = async (request, response) => {
  const { user_id, f_name, l_name, role_id, email, user_type, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, password } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    if (!f_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'f_name' })
    }
    if (!l_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'l_name' })
    }
    if (!role_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'role_id' })
    }
    if (!email) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'email' })
    }
    if (!password) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'password' })
    }
    if (!user_type) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_type' })
    }
    if (!view_home) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_home' })
    }
    if (!manage_home) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'manage_home' })
    }
    if (!view_my_add) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_my_add' })
    }
    if (!manage_my_add) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'manage_my_add' })
    }
    if (!chat) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'chat' })
    }
    if (!view_unavailability) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_unavailability' })
    }
    if (!manage_unavailability) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'manage_unavailability' })
    }
    if (!view_my_wallet) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_my_wallet' })
    }
    if (!view_history) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_history' })
    }
    var owner_id = decode(user_id)
    const staff_id = request.file ? request.file.filename : null;
    let checkUser = "SELECT mobile FROM user_master WHERE f_name = ? AND delete_flag = 0 AND owner_id = ?";
    connection.query(checkUser, [f_name, user_id], async (error, result) => {
      if (error) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
      }
      if (result.length > 0) {
        return response.status(200).json({ success: false, msg: languageMessages.mobileNotRegistered, key: 'username' })
      }
      const new_pass = await hashPassword(password);
      let InsertData = "INSERT INTO user_master (password,owner_id ,f_name , l_name, name, role_id, user_type, email, staff_id, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history , createtime, updatetime,staff_add_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)";
      let value = [new_pass, owner_id, f_name, l_name, (f_name + ' ' + l_name), role_id, user_type, email, staff_id, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history, createtime, updatetime]
      connection.query(InsertData, value, async (InsertError, InsertResult) => {
        if (InsertError) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: InsertError.message })
        }
        if (InsertResult.affectedRow == 0) {
          return response.status(200).json({ success: false, msg: languageMessages.StaffAddError, key: '1' })
        } else {
          const title = "Account Created Safff";
          const app_name = "MyBoat";
          const app_logo = "https://meribhiapp.com/2025/my_boat/server/logo/Frame%201707480073.png";
          const mailRes = await mailerAccountStaffCreate(
            app_name,
            l_name,
            title,
            f_name,
            email,
            password,
            app_logo
          );
          if (mailRes.status === "yes") {
            return response.status(200).json({ success: true, msg: languageMessages.StaffAdded })
          } else {
            return response.status(200).json({ success: false, msg: languageMessages.StaffAddError, key: '2' })
          }
        }
      })
    })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
const editStaffByAdminSide = async (request, response) => {
  const { staff_id, user_id, f_name, l_name, role_id, email, user_type, view_home, manage_home, view_my_add, manage_my_add, chat, view_unavailability, manage_unavailability, view_my_wallet, view_history } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    if (!staff_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'staff_id' })
    }
    if (!f_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'f_name' })
    }
    if (!l_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'l_name' })
    }
    if (!role_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'role_id' })
    }
    if (!email) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'email' })
    }
    if (!user_type) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_type' })
    }
    if (!view_home) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_home' })
    }
    if (!manage_home) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'manage_home' })
    }
    if (!view_my_add) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_my_add' })
    }
    if (!manage_my_add) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'manage_my_add' })
    }
    if (!chat) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'chat' })
    }
    if (!view_unavailability) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_unavailability' })
    }
    if (!manage_unavailability) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'manage_unavailability' })
    }
    if (!view_my_wallet) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_my_wallet' })
    }
    if (!view_history) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'view_history' })
    }
    const staff_id_upload = request.file ? request.file.filename : null;
    let checkUser = "SELECT mobile FROM user_master WHERE f_name = ? AND delete_flag = 0 AND user_id != ? AND owner_id = ? ";
    connection.query(checkUser, [f_name, staff_id, user_id], async (error, result) => {
      if (error) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
      }
      if (result.length > 0) {
        return response.status(200).json({ success: false, msg: languageMessages.mobileNotRegistered, user_id_endode: user_id_endode });
      }
      var InsertData = "";
      var value = [];
      if (staff_id_upload !== null) {
        InsertData = `UPDATE user_master 
                          SET l_name = ?, name = ?, role_id = ?, user_type = ?, email = ?, 
                              staff_id = ?, view_home = ?, manage_home = ?, view_my_add = ?, manage_my_add = ?, 
                              chat = ?, view_unavailability = ?, manage_unavailability = ?, view_my_wallet = ?, view_history = ?, 
                              updatetime = NOW(), staff_add_by = 1
                          WHERE delete_flag = 0 AND user_id = ?`;
        value = [l_name, (f_name + ' ' + l_name), role_id, user_type, email,
          staff_id_upload, view_home, manage_home, view_my_add, manage_my_add,
          chat, view_unavailability, manage_unavailability, view_my_wallet, view_history
          , staff_id];  // FIXED: Added `staff_id` at the end
      } else {
        InsertData = `UPDATE user_master 
                          SET l_name = ?, name = ?, role_id = ?, user_type = ?, email = ?, 
                              view_home = ?, manage_home = ?, view_my_add = ?, manage_my_add = ?, 
                              chat = ?, view_unavailability = ?, manage_unavailability = ?, view_my_wallet = ?, view_history = ?, 
                              updatetime = NOW(), staff_add_by = 1
                          WHERE delete_flag = 0 AND user_id = ?`;
        value = [l_name, (f_name + ' ' + l_name), role_id, user_type, email,
          view_home, manage_home, view_my_add, manage_my_add,
          chat, view_unavailability, manage_unavailability, view_my_wallet, view_history,
          staff_id]; // FIXED: Added `staff_id` at the end
      }
      connection.query(InsertData, value, async (InsertError, InsertResult) => {
        if (InsertError) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: InsertError.message });
        }
        if (InsertResult.affectedRows == 0) {  // FIXED: Corrected `affectedRow` to `affectedRows`
          return response.status(200).json({ success: false, msg: languageMessages.staffEditError, key: '1' });
        } else {
          return response.status(200).json({ success: true, msg: languageMessages.staffEdit });
        }
      });
    });
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
const deleteStaffByAdminSide = async (request, response) => {
  const { staff_id } = request.body;
  try {
    if (!staff_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'staff_id' })
    }
    var InsertData = `UPDATE user_master SET delete_flag = 1, updatetime = NOW() WHERE delete_flag = 0 AND user_id = ?`;
    var value = [staff_id];

    connection.query(InsertData, value, async (InsertError, InsertResult) => {
      if (InsertError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: InsertError.message });
      }
      if (InsertResult.affectedRows == 0) {
        return response.status(200).json({ success: false, msg: languageMessages.deleteStaffError, key: '1' });
      } else {
        return response.status(200).json({ success: true, msg: languageMessages.deleteStaff });
      }
    });
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
const addBoatsByAdmin = async (request, response) => {
  let { owner_id, boat_name, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, boat_brand } = request.body;
  owner_id = decode(owner_id)
  try {
    // Check for missing parameters
    if (!owner_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'owner_id' });
    }
    if (!boat_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_name_english' });
    }
    if (!boat_brand) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_brand' });
    }
    if (!boat_registration_number) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_registration_number' });
    }
    if (!boat_year) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_year' });
    }
    if (!boat_size) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_size' });
    }
    if (!boat_capacity) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_capacity' });
    }
    if (!cabins) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'cabins' });
    }
    if (!toilet) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'toilet' });
    }
    // Check if boat name already exists
    let checkName = await new Promise((resolve, reject) => {
      let checkQuery = "SELECT boat_id FROM boat_master WHERE boat_name_english = ? AND delete_flag = 0 AND user_id = ?";
      connection.query(checkQuery, [boat_name, owner_id], (err, res) => {
        if (err) {
          reject(err);
        } else {
          resolve(res);
        }
      });
    });
    if (checkName.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.boatExist, key: "boatAlredyExits" });
    }
    // Set timestamps
    let createtime = new Date();
    let updatetime = new Date();
    // Insert the new boat
    let result = await new Promise((resolve, reject) => {
      let insertQuery = `INSERT INTO boat_master (user_id,boat_name_english, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, createtime, updatetime,boat_brand) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)`;

      let values = [owner_id, boat_name, boat_registration_number, boat_year, boat_size,
        boat_capacity, cabins, toilet, createtime, updatetime, boat_brand];
      connection.query(insertQuery, values, (err, res) => {
        if (err) {
          reject(err);
        } else {
          resolve(res);
        }
      });
    });
    if (result.affectedRows === 0) {
      return response.status(500).json({ success: false, msg: languageMessages.boatError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.boatInsert });
  } catch (error) {
    return response.status(500).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' });
  }
};
const editBoat = async (request, response) => {
  const { user_id, boat_id, boat_name, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, boat_brand } = request.body;

  try {
    // Check for missing parameters
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
    }
    if (!boat_brand) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_brand' });
    }
    if (!boat_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
    }
    if (!boat_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_name_english' });
    }
    if (!boat_registration_number) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_registration_number' });
    }
    if (!boat_year) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_year' });
    }
    if (!boat_size) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_size' });
    }
    if (!boat_capacity) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_capacity' });
    }
    if (!cabins) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'cabins' });
    }
    if (!toilet) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'toilet' });
    }
    // Check if boat name already exists
    let checkName = await new Promise((resolve, reject) => {
      let checkQuery = "SELECT boat_id FROM boat_master WHERE boat_name_english = ? AND delete_flag = 0 AND user_id != ?";
      connection.query(checkQuery, [boat_name, user_id], (err, res) => {
        if (err) {
          reject(err);
        } else {
          resolve(res);
        }
      });
    });
    if (checkName.length > 0) {
      return response.status(200).json({ success: false, msg: languageMessages.boatExist });
    }
    // Insert the new boat
    let result = await new Promise((resolve, reject) => {
      let updateQuery = "UPDATE boat_master SET boat_brand= ?, boat_name_english = ?, boat_registration_number = ?, boat_year = ?, boat_size = ?, boat_capacity = ?, cabins = ?, toilet = ?, updatetime = NOW() WHERE boat_id = ?";
      let values = [boat_brand, boat_name, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, boat_id];
      connection.query(updateQuery, values, (err, res) => {
        if (err) {
          reject(err);
        } else {
          resolve(res);
        }
      });
    });
    if (result.affectedRows === 0) {
      return response.status(500).json({ success: false, msg: languageMessages.boatUpdateError });
    }
    return response.status(200).json({ success: true, msg: languageMessages.boatUpdated });
  } catch (error) {
    return response.status(500).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' });
  }
}
// delete boat
const deleteBoat = async (request, response) => {
  const { boat_id } = request.body;
  try {
    if (!boat_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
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
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let DeleteBoatSql = await new Promise((resolve, reject) => {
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
    if (DeleteBoatSql.affectedRow == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.BoatDeleteError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.BoatDeleted })
  }
  catch (error) {
    return response.status({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}

const getBoatDetail = async (request, response) => {
  const { boat_id } = request.query;
  try {
    if (!boat_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
    }
    let checkBoat = await new Promise((resolve, reject) => {
      let check = "SELECT boat_brand, boat_id, user_id, boat_image, boat_name_english, boat_name_arabic, boat_name_french, boat_name_italian, boat_name_korean, boat_registration_number, boat_year, boat_size, boat_capacity, cabins, toilet, DATE_FORMAT(createtime, '%d-%m-%Y %h:%i %p') AS createtime FROM boat_master WHERE boat_id = ? AND delete_flag = 0";
      connection.query(check, [boat_id], async (err, res) => {
        if (err) {
          reject(err)
        }
        else {
          resolve(res)
        }
      })
    })
    if (checkBoat.length <= 0) {
      return response.status(200).json({ success: true, msg: languageMessages.msgDataNotFound, boat_data: {} })
    }
    if (checkBoat.length > 0) {
      return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, boat_data: checkBoat.length > 0 ? checkBoat[0] : {} })
    }
  }
  catch (error) {
    return response.status({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}
const viewStaffByIdAdmin = async (request, response) => {
  let { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    user_id = decode(user_id);
    const userCheck = await new Promise((resolve, reject) => {
      let query = "SELECT * FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 2";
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
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, staff_arr: userCheck.length > 0 ? userCheck[0] : {} })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}

const fetchBoatData = async (request, response) => {

  try {

    var userCheck = await new Promise((resolve, reject) => {
      let query = "SELECT bm.boat_id,bm.boat_name_english FROM boat_master bm JOIN user_master um ON bm.user_id = um.user_id WHERE bm.delete_flag = 0 AND um.delete_flag = 0 ORDER BY bm.boat_id DESC;";
      connection.query(query, async (err, res) => {
        if (err) {
          reject(err);
        }
        else if (res.length == 0) {
          resolve('NA')
        }
        else {
          resolve(res)
        }
      })
    })
    if (userCheck.length == 0) {
      return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, boat_arr: [] })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, boat_arr: userCheck })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}





async function getEquipmentData(item_id, quantity, price, checked) {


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
            price: price,
            checkStatus: checked
          })
          resolve(equipment_arr.length > 0 ? equipment_arr[0] : "NA")
        } else {
          resolve("NA")
        }
      }
    })
  })
}

async function getFoodData(item_id, quantity, price, checked) {


  return new Promise((resolve, reject) => {
    var sqlSelect = "SELECT food_category_id, food_category_english FROM food_category_master WHERE food_category_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [item_id], async (error, result) => {
      if (error) {
        reject(error.message)
      }

      else {
        var food_arr = [];
        if (result.length > 0) {
          food_arr.push({
            food_category_id: result[0].food_category_id,
            food_category_english: result[0].food_category_english,
            quantity: quantity,
            foodPrice: price,
            checkFoodStatus: checked
          })
          resolve(food_arr.length > 0 ? food_arr[0] : "NA")
        } else {
          resolve("NA")
        }
      }
    })
  })
}
async function getActivityData(item_id, quantity, price, checked) {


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
            entertainmentPrice: price,
            checkEntertainmentStatus: checked
          })
          resolve(activity_arr.length > 0 ? activity_arr[0] : "NA")
        } else {
          resolve("NA")
        }
      }
    })
  })
}


async function getDestination(item_id, quantity, price, checked) {


  return new Promise((resolve, reject) => {
    var sqlSelect = "SELECT destination_id, destination_image, destination_english, destination_arabic, destination_french FROM destination_master WHERE destination_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [item_id], async (error, result) => {
      if (error) {
        reject(error.message)
      }

      else {
        var destination_arr = [];
        if (result.length > 0) {
          destination_arr.push({
            destination_id: result[0].destination_id,
            destination_english: result[0].destination_english,
            quantity: quantity,
            destinationPrice: price,
            checkdesctinationStatus: checked
          })
          resolve(destination_arr.length > 0 ? destination_arr[0] : "NA")
        } else {
          resolve("NA")
        }
      }
    })
  })
}


async function generateOTP(limit) {
  var digits = '0123456789';
  let OTP = '';
  for (let i = 0; i < limit; i++) {
    OTP += digits[Math.floor(Math.random() * 10)];
  }
  return OTP;
}



// add trip 
// const addTrip = async (request, response) => {
//   const { 
//       user_id, trip_name_english, trip_name_arabic, advertisement_type, 
//       captain_name_english, captain_name_arabic, contact_number, gender, 
//       country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, 
//       longitude, max_people, description_english, description_arabic,  
//       coupon_discount, discount, trip_time, price_per_hour, minimum_hours, 
//       idle_hours, trip_date,
//       // ID   ,    Price     ,     Check   
//       equipmentId, equipmentPrice, equipmentChecked,
//       foodId, foodPrice, foodChecked,
//       activityId, activityPrice, activityChecked ,
//       destinationId, destinationPrice, destinationCheck,
//       // from_time, to_time, dates,
//       free_to_cancel
//   } = request.body;



//   try {
//       // Check for required files
//       if (!request.files || !request.files['image']) {
//           return response.status(200).json({ 
//               success: false, 
//               msg: languageMessages.msg_empty_param, 
//               key: 'image' 
//           });
//       }

//       const images = request.files['image'];
//       const mainImage = images[0]; // First image is considered main image

//       const requiredFields = [
//           'user_id', 'trip_name_english', 'trip_name_arabic', 'advertisement_type', 
//           'captain_name_english', 'captain_name_arabic', 'contact_number', 'gender', 
//           'country_id', 'trip_type_id', 'boat_id', 'city_id', 'pickup_point', 
//           'latitude', 'longitude', 'max_people', 'description_english', 
//           'description_arabic', 'coupon_discount', 'discount', 'trip_time', 
//           'price_per_hour', 'minimum_hours', 'idle_hours', 'trip_date', 

//            'free_to_cancel',

//           // 'equipmentId', 'equipmentPrice', 'equipmentChecked',
//           // 'foodId', 'foodPrice', 'foodChecked',
//           // 'activityId', 'activityPrice', 'activityChecked',
//           // 'destinationId', 'destinationPrice', 'destinationCheck'


//       ];

//       // Validate required fields
//       for (const field of requiredFields) {
//           if (!request.body[field]) {
//               return response.status(200).json({ 
//                   success: false, 
//                   msg: languageMessages.msg_empty_param, 
//                   key: field 
//               });
//           }
//       }

//       // Check user exists and is active
//       const CheckUser = await new Promise((resolve, reject) => {
//           const check = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//           connection.query(check, [user_id], (error, result) => {
//               if (error) reject(error);
//               else resolve(result);
//           });
//       });

//       if (CheckUser.length === 0) {
//           return response.status(404).json({ 
//               success: false, 
//               msg: languageMessages.msgDataNotFound 
//           });
//       }

//       if (CheckUser[0].active_flag === 0) {
//           return response.status(403).json({ 
//               success: false, 
//               msg: languageMessages.accountdeactivated, 
//               active_flag: 0 
//           });
//       }

//       const random_id = await generateOTP(10);
//       const currentTime = new Date();

//       // Insert trip master record
//       const InsertData = await new Promise((resolve, reject) => {
//           const InsertQuery = `
//               INSERT INTO trip_master (
//                   user_id, random_id, trip_name_english, trip_name_arabic, 
//                   trip_image, advertisement_type, captain_name_english, 
//                   captain_name_arabic, contact_number, gender, country_id, 
//                   trip_type_id, boat_id, city_id, pickup_point, latitude, 
//                   longitude, max_people, description_english, description_arabic, 
//                   idle_hours, coupon_discount, discount, trip_time, from_time, 
//                   to_time, minimum_hours, price_per_hour, trip_date, dates, 
//                   destination_id, free_to_cancel, createtime, updatetime
//               ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

//           const values = [
//               user_id, random_id, trip_name_english, trip_name_arabic,
//               mainImage.filename, advertisement_type, captain_name_english,
//               captain_name_arabic, contact_number, gender, country_id,
//               trip_type_id, boat_id, city_id, pickup_point, latitude,
//               longitude, max_people, description_english, description_arabic,
//               idle_hours, coupon_discount, discount, trip_time, from_time || null,
//               to_time || null, minimum_hours, price_per_hour, trip_date, dates || null,
//               destinationId, free_to_cancel, currentTime, currentTime
//           ];

//           connection.query(InsertQuery, values, (err, result) => {
//               if (err) reject(err);
//               else resolve(result);
//           });
//       });

//       const trip_id = InsertData.insertId;

//       // Insert trip images
//       await Promise.all(images.map(img => {
//           return new Promise((resolve, reject) => {
//               const Insert = `
//                   INSERT INTO trip_image_master 
//                   (trip_id, image, createtime, updatetime) 
//                   VALUES (?,?,?,?)`;

//               connection.query(Insert, 
//                   [trip_id, img.filename, currentTime, currentTime], 
//                   (err, res) => {
//                       if (err) reject(err);
//                       else resolve(res);
//                   });
//           });
//       }));

//       // Process equipment items
//       if (equipmentId && equipmentChecked && equipmentPrice) {
//           const equipmentIdArr = equipmentId.split(',');
//           const equipmentPriceArr = equipmentPrice.split(',');
//           const equipmentcheckArr = equipmentChecked.split(',');


//               await Promise.all(equipmentIdArr.map((item, i) => {
//                   return new Promise((resolve, reject) => {
//                       const Insert = `
//                           INSERT INTO trip_item_master 
//                           (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                           VALUES (?,?,?,?,?,?,?)`;

//                       connection.query(Insert, 
//                           [trip_id, 0, item, equipmentcheckArr[i], equipmentPriceArr[i], 
//                            currentTime, currentTime], 
//                           (err, res) => {
//                               if (err) reject(err);
//                               else resolve(res);
//                           });
//                   });
//               }));

//       }

//       // Process food items (similar to equipment)
//       if (foodId && foodChecked && foodPrice) {
//           const foodIdArr = foodId.split(',');
//           const foodPriceArr = foodPrice.split(',');
//           const foodCheckedArr = foodChecked.split(',');

//           if (foodIdArr.length === foodPriceArr.length && 
//             foodCheckedArr.length === foodIdArr.length) {

//               await Promise.all(foodId.map((item, i) => {
//                   return new Promise((resolve, reject) => {
//                       const Insert = `
//                           INSERT INTO trip_item_master 
//                           (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                           VALUES (?,?,?,?,?,?,?)`;

//                       connection.query(Insert, 
//                           [trip_id, 1, item, foodCheckedArr[i], foodPriceArr[i], 
//                            currentTime, currentTime], 
//                           (err, res) => {
//                               if (err) reject(err);
//                               else resolve(res);
//                           });
//                   });
//               }));
//           }
//       }

//       // Process activity items (similar to equipment)
//       if (activityId && activityChecked && activityPrice) {
//           const activityIdArr = activityId.split(',');
//           const activityPriceArr = activityPrice.split(',');
//           const activityCheckedArr = activityChecked.split(',');

//           if (activityIdArr.length === activityPriceArr.length && 
//             activityCheckedArr.length === activityIdArr.length) {

//               await Promise.all(activityIdArr.map((item, i) => {
//                   return new Promise((resolve, reject) => {
//                       const Insert = `
//                           INSERT INTO trip_item_master 
//                           (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                           VALUES (?,?,?,?,?,?,?)`;

//                       connection.query(Insert, 
//                           [trip_id, 2, item, activityCheckedArr[i], activityPriceArr[i], 
//                            currentTime, currentTime], 
//                           (err, res) => {
//                               if (err) reject(err);
//                               else resolve(res);
//                           });
//                   });
//               }));
//           }
//       }

//         // Process activity items (similar to equipment)
//         if (destinationId && destinationCheck && destinationPrice) {
//           const destinationIdArr = destinationId.split(',');
//           const destinationPriceArr = destinationPrice.split(',');
//           const destinationCheckedArr = destinationCheck.split(',');

//           if (destinationIdArr.length === destinationPriceArr.length && 
//             destinationCheckedArr.length === destinationIdArr.length) {

//               await Promise.all(destinationIdArr.map((item, i) => {
//                   return new Promise((resolve, reject) => {
//                       const Insert = `
//                           INSERT INTO trip_item_master 
//                           (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                           VALUES (?,?,?,?,?,?,?)`;

//                       connection.query(Insert, 
//                           [trip_id, 3, item, destinationCheckedArr[i], destinationPriceArr[i], 
//                            currentTime, currentTime], 
//                           (err, res) => {
//                               if (err) reject(err);
//                               else resolve(res);
//                           });
//                   });
//               }));
//           }
//       }



//       return response.status(201).json({ 
//           success: true, 
//           msg: languageMessages.TripAdded,
//           trip_id: trip_id
//       });

//   } catch (error) {
//       console.error('Error in addTrip:', error);
//       return response.status(500).json({ 
//           success: false, 
//           msg: languageMessages.internalServerError, 
//           error: error.message 
//       });
//   }
// };


// Checking API  
//Working Fine 
// const addTrip = async (request, response) => {
//   const { 
//     user_id, trip_name_english, trip_name_arabic, advertisement_type, 
//     captain_name_english, captain_name_arabic, contact_number, gender, 
//     country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, 
//     longitude, max_people, description_english, description_arabic,  
//     coupon_discount, discount, trip_time, price_per_hour, minimum_hours, 
//     idle_hours, trip_date, from_time, to_time, dates,
//     free_to_cancel,
//     equipmentId, equipmentPrice, equipmentChecked,
//     foodId, foodPrice, foodChecked,
//     activityId, activityPrice, activityChecked,
//     destinationId, destinationPrice, destinationCheck
//   } = request.body;

//   try {
//     // Check for required files
//     // if (!request.files || !request.files['image']) {
//     //   return response.status(200).json({ 
//     //     success: false, 
//     //     msg: languageMessages.msg_empty_param, 
//     //     key: 'image' 
//     //   });
//     // }

// const images = request.files['image'];
// const mainImage = images[0];

//     // Validate required fields
//     const requiredFields = [
//       'user_id', 'trip_name_english', 'trip_name_arabic', 'advertisement_type', 
//       'captain_name_english', 'captain_name_arabic', 'contact_number', 'gender', 
//       'country_id', 'trip_type_id', 'boat_id', 'city_id', 'pickup_point', 
//       'latitude', 'longitude', 'max_people', 'description_english', 
//       'description_arabic', 'coupon_discount', 'discount', 'trip_time', 
//       'price_per_hour', 'minimum_hours', 'idle_hours', 'trip_date', 
//       'free_to_cancel'
//     ];

//     for (const field of requiredFields) {
//       if (!request.body[field]) {
//         return response.status(200).json({ 
//           success: false, 
//           msg: languageMessages.msg_empty_param, 
//           key: field 
//         });
//       }
//     }

//     // Check user exists and is active
//     const [CheckUser] = await new Promise((resolve, reject) => {
//       const check = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//       connection.query(check, [user_id], (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });

//     if (!CheckUser) {
//       return response.status(404).json({ 
//         success: false, 
//         msg: languageMessages.msgDataNotFound 
//       });
//     }

//     if (CheckUser.active_flag === 0) {
//       return response.status(403).json({ 
//         success: false, 
//         msg: languageMessages.accountdeactivated, 
//         active_flag: 0 
//       });
//     }

// const random_id = await generateOTP(10);
// const currentTime = new Date();

//     // Start transaction
//     await new Promise((resolve, reject) => {
//       connection.beginTransaction(err => {
//         if (err) reject(err);
//         else resolve();
//       });
//     });

//     try {
//       // Insert trip master record
//       const InsertData = await new Promise((resolve, reject) => {
// const InsertQuery = `
//   INSERT INTO trip_master (
//     user_id, random_id, trip_name_english, trip_name_arabic, 
//     trip_image, advertisement_type, captain_name_english, 
//     captain_name_arabic, contact_number, gender, country_id, 
//     trip_type_id, boat_id, city_id, pickup_point, latitude, 
//     longitude, max_people, description_english, description_arabic, 
//     idle_hours, coupon_discount, discount, trip_time, from_time, 
//     to_time, minimum_hours, price_per_hour, trip_date, dates, 
//     destination_id, free_to_cancel, createtime, updatetime
//   ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

// const values = [
//   user_id, random_id, trip_name_english, trip_name_arabic,
//   mainImage.filename, advertisement_type, captain_name_english,
//   captain_name_arabic, contact_number, gender, country_id,
//   trip_type_id, boat_id, city_id, pickup_point, latitude,
//   longitude, max_people, description_english, description_arabic,
//   idle_hours, coupon_discount, discount, trip_time, from_time || null,
//   to_time || null, minimum_hours, price_per_hour, trip_date, dates || null,
//   destinationId, free_to_cancel, currentTime, currentTime
// ];

//         connection.query(InsertQuery, values, (err, result) => {
//           if (err) reject(err);
//           else resolve(result);
//         });
//       });

//       const trip_id = InsertData.insertId;

//       // Insert trip images
//       await Promise.all(images.map(img => {
//         return new Promise((resolve, reject) => {
// const Insert = `
//   INSERT INTO trip_image_master 
//   (trip_id, image, createtime, updatetime) 
//   VALUES (?,?,?,?)`;

// connection.query(Insert, 
//   [trip_id, img.filename, currentTime, currentTime], 
//   (err, res) => {
//     if (err) reject(err);
//     else resolve(res);
//   });
//         });
//       }));

//       // Helper function to insert items
//       const insertItems = async (trip_id, type, ids, prices, checks) => {
//         if (!ids || !prices || !checks) return;

//         const idArr = ids.split(',');
//         const priceArr = prices.split(',');
//         const checkArr = checks.split(',');

//         if (idArr.length !== priceArr.length || idArr.length !== checkArr.length) {
//           throw new Error(`Invalid ${type} data: arrays must be same length`);
//         }

//         await Promise.all(idArr.map((item, i) => {
//           return new Promise((resolve, reject) => {
//             const Insert = `
//               INSERT INTO trip_item_master 
//               (trip_id, type, item_id, checked, price, createtime, updatetime) 
//               VALUES (?,?,?,?,?,?,?)`;

//             connection.query(Insert, 
//               [trip_id, type, item, checkArr[i], priceArr[i], 
//               currentTime, currentTime], 
//               (err, res) => {
//                 if (err) reject(err);
//                 else resolve(res);
//               });
//           });
//         }));
//       };

//       // Process all item types
//       await insertItems(trip_id, 0, equipmentId, equipmentPrice, equipmentChecked);
//       await insertItems(trip_id, 1, foodId, foodPrice, foodChecked);
//       await insertItems(trip_id, 2, activityId, activityPrice, activityChecked);
//       await insertItems(trip_id, 3, destinationId, destinationPrice, destinationCheck);

//       // Commit transaction
//       await new Promise((resolve, reject) => {
//         connection.commit(err => {
//           if (err) reject(err);
//           else resolve();
//         });
//       });

//       return response.status(201).json({ 
//         success: true, 
//         msg: languageMessages.TripAdded,
//         trip_id: trip_id
//       });

//     } catch (error) {
//       // Rollback on error
//       await new Promise((resolve, reject) => {
//         connection.rollback(() => {
//           resolve();
//         });
//       });
//       throw error;
//     }

//   } catch (error) {
//     console.error('Error in addTrip:', error);
// return response.status(500).json({ 
//   success: false, 
//   msg: languageMessages.internalServerError, 
//   error: error.message 
// });
//   }
// };

// const addTrip = async (request, response) => {
//   const { 
//     user_id, 
//     captain_name_english, 
//     captain_name_arabic, 
//     max_people,
//     contact_number,
//     discount,
//     coupon_discount,
//     description_english,
//     description_arabic,
//     gender,
//     country_id,
//     city_id,
//     advertisement_type,
//     boat_id,
//     pickup_point,
//     price_per_hour,
//     minimum_hours,
//     idle_hours,
//     free_to_cancel,
//     equipment_arr,
//     food_arr,
//     entertainment_arr: activity_arr,
//     destination_arr,
//     // trip_name_english,
//     // trip_name_arabic,
//     trip_time,
//     trip_date,
//     from_time,
//     to_time,
//     dates,
//     fixed_time,

//     trip_date_type,
//     trip_open_time,
//     trip_close_time,
//     longitude,
//     latitude,
//     // trip_date
//     // pickup_point

//     trip_type_id,

//   } = request.body;


//   if(trip_time == 0){
//     try {

//       if (!request.files || !request.files['image']) {
//         return response.status(200).json({ 
//           success: false, 
//           msg: languageMessages.msg_empty_param, 
//           key: 'image' 
//         });
//       }

//       const images = request.files['image'];
//       const mainImage = images[0];

//       // Validate required fields
//       const requiredFields = [
//         'user_id',  'advertisement_type', 
//         'captain_name_english', 'captain_name_arabic', 'contact_number', 'gender', 
//         'country_id', 'boat_id', 'city_id', 'pickup_point', 'max_people', 
//         'description_english', 'description_arabic', 'coupon_discount', 'discount', 
//         'trip_time', 'price_per_hour', 'minimum_hours', 'idle_hours', 'trip_date', 
//         'free_to_cancel','longitude', 'latitude',
//         'trip_type_id','trip_open_time', 'trip_close_time'
//       ];


//       for (const field of requiredFields) {
//         if (!request.body[field] ) {
//           return response.status(200).json({ 
//             success: false, 
//             msg: languageMessages.msg_empty_param, 
//             key: field 
//           });
//         }
//       }


//       const [CheckUser] = await new Promise((resolve, reject) => {
//         const check = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//         connection.query(check, [user_id], (error, result) => {
//           if (error) reject(error);
//           else resolve(result);
//         });
//       });

//       if (!CheckUser) {
//         return response.status(404).json({ 
//           success: false, 
//           msg: languageMessages.msgDataNotFound 
//         });
//       }

//       if (CheckUser.active_flag === 0) {
//         return response.status(403).json({ 
//           success: false, 
//           msg: languageMessages.accountdeactivated, 
//           active_flag: 0 
//         });
//       }

//       const random_id = await generateOTP(10);
//       const currentTime = new Date();


//       await new Promise((resolve, reject) => {
//         connection.beginTransaction(err => {
//           if (err) reject(err);
//           else resolve();
//         });
//       });

//       try {

//         const InsertData = await new Promise((resolve, reject) => {
//           const InsertQuery = `
//             INSERT INTO trip_master (
//               user_id, random_id, 
//               trip_image, advertisement_type, captain_name_english, 
//               captain_name_arabic, contact_number, gender, country_id, 
//               boat_id, city_id, pickup_point, max_people, description_english, 
//               description_arabic, idle_hours, coupon_discount, discount, 
//               trip_time, from_time, to_time, minimum_hours, price_per_hour, 
//               trip_date, dates, free_to_cancel,latitude, longitude, trip_type_id, createtime, updatetime
//             ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

//           const values = [
//             user_id, random_id, 
//             mainImage.filename, advertisement_type, captain_name_english,
//             captain_name_arabic, contact_number, gender, country_id,
//             boat_id, city_id, pickup_point, max_people, description_english, 
//             description_arabic, idle_hours, coupon_discount, discount,
//             trip_time, trip_open_time, trip_close_time , minimum_hours, 
//             price_per_hour, trip_date, trip_date , free_to_cancel, latitude, longitude, trip_type_id,
//             currentTime, currentTime
//           ];

//           connection.query(InsertQuery, values, (err, result) => {
//             if (err) reject(err);
//             else resolve(result);
//           });
//         });

//         const trip_id = InsertData.insertId;

//         // Insert trip images (without Promise.all)
//         for (const img of images) {
//           await new Promise((resolve, reject) => {
//             const Insert = `
//               INSERT INTO trip_image_master 
//               (trip_id, image, createtime, updatetime) 
//               VALUES (?,?,?,?)`;

//             connection.query(Insert, 
//               [trip_id, img.filename, currentTime, currentTime], 
//               (err, res) => {
//                 if (err) reject(err);
//                 else resolve(res);
//               });
//           });
//         }


//         const insertItemsFromArray = async (trip_id, type, itemsArray) => {
//           if (!itemsArray || !Array.isArray(itemsArray)) return;

//           for (const item of itemsArray) {
//             await new Promise((resolve, reject) => {
//               const Insert = `
//                 INSERT INTO trip_item_master 
//                 (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                 VALUES (?,?,?,?,?,?,?)`;

//               // Determine the check status and price based on the item type
//               let checked, price;
//               if (type === 0) { // Equipment
//                 checked = item.checkStatus;
//                 price = item.price;
//               } else if (type === 1) { // Food
//                 checked = item.checkStatus;
//                 price = item.price;
//               } else if (type === 2) { // Activity/Entertainment
//                 checked = item.checkEntertainmentStatus;
//                 price = item.entertainmentPrice;
//               } else if (type === 3) { // Destination
//                 checked = item.checkStatus;
//                 price = item.price;
//               }

//               connection.query(Insert, 
//                 [trip_id, type, 
//                  item.equipment_id || item.food_category_id || item.activity_id || item.destination_id, 
//                  checked, price, currentTime, currentTime], 
//                 (err, res) => {
//                   if (err) reject(err);
//                   else resolve(res);
//                 });
//             });
//           }
//         };

//         // Process all item types from arrays
//         if (equipment_arr) {
//           const equipmentArray = typeof equipment_arr === 'string' ? JSON.parse(equipment_arr) : equipment_arr;
//           await insertItemsFromArray(trip_id, 0, equipmentArray);
//         }

//         if (food_arr) {
//           const foodArray = typeof food_arr === 'string' ? JSON.parse(food_arr) : food_arr;
//           await insertItemsFromArray(trip_id, 1, foodArray);
//         }

//         if (activity_arr) {
//           const activityArray = typeof activity_arr === 'string' ? JSON.parse(activity_arr) : activity_arr;
//           await insertItemsFromArray(trip_id, 2, activityArray);
//         }

//         if (destination_arr) {
//           const destinationArray = typeof destination_arr === 'string' ? JSON.parse(destination_arr) : destination_arr;
//           await insertItemsFromArray(trip_id, 3, destinationArray);
//         }

//         // Commit transaction
//         await new Promise((resolve, reject) => {
//           connection.commit(err => {
//             if (err) reject(err);
//             else resolve();
//           });
//         });

//         return response.status(201).json({ 
//           success: true, 
//           msg: languageMessages.TripAdded,
//           trip_id: trip_id
//         });

//       } catch (error) {
//         // Rollback on error
//         await new Promise((resolve, reject) => {
//           connection.rollback(() => {
//             resolve();
//           });
//         });
//         console.error('Transaction error:', error);
//         return response.status(500).json({ 
//           success: false, 
//           msg: languageMessages.internalServerError, 
//           error: error.message ,
//           key :"2"
//         });
//       }

//     } catch (error) {
//       console.error('Error in addTrip:', error);
//       return response.status(500).json({ 
//         success: false, 
//         msg: languageMessages.internalServerError, 
//         error: error.message ,
//         key :"1"
//       });
//     }
//   }else{
//     try {

//       if (!request.files || !request.files['image']) {
//         return response.status(200).json({ 
//           success: false, 
//           msg: languageMessages.msg_empty_param, 
//           key: 'image' 
//         });
//       }

//       const images = request.files['image'];
//       const mainImage = images[0];

//       // Validate required fields
//       const requiredFields = [
//         'user_id',  'advertisement_type', 
//         'captain_name_english', 'captain_name_arabic', 'contact_number', 'gender', 
//         'country_id', 'boat_id', 'city_id', 'pickup_point', 'max_people', 
//         'description_english', 'description_arabic', 'coupon_discount', 'discount', 
//         'trip_time', 'price_per_hour', 'minimum_hours', 'idle_hours',
//         'free_to_cancel','longitude', 'latitude',
//         'trip_type_id','trip_date_type'
//       ];

//       for (const field of requiredFields) {
//         if (!request.body[field] ) {
//           return response.status(200).json({ 
//             success: false, 
//             msg: languageMessages.msg_empty_param, 
//             key: field 
//           });
//         }


//       if (trip_time === 0) {
//         if (!trip_close_time) return response.status(200).json({ success: false, message: `trip_close_time is required` });
//         if (!trip_open_time) return response.status(200).json({ success: false, message: `trip_open_time is required` });
//       } else if (trip_time === 1) {
//         if (!fixed_time) return response.status(200).json({ success: false, message: `fixed_time is required` });
//       }

//       if (trip_date_type === 1 && !trip_date) {
//         return response.status(200).json({ success: false, message: `trip_date is required` });
//       }

//       // Check user exists and is active
//       const [CheckUser] = await new Promise((resolve, reject) => {
//         const check = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//         connection.query(check, [user_id], (error, result) => {
//           if (error) reject(error);
//           else resolve(result);
//         });
//       });

//       if (!CheckUser) {
//         return response.status(404).json({ 
//           success: false, 
//           msg: languageMessages.msgDataNotFound 
//         });
//       }

//       if (CheckUser.active_flag === 0) {
//         return response.status(403).json({ 
//           success: false, 
//           msg: languageMessages.accountdeactivated, 
//           active_flag: 0 
//         });
//       }

//       const random_id = await generateOTP(10);
//       const currentTime = new Date();


//       await new Promise((resolve, reject) => {
//         connection.beginTransaction(err => {
//           if (err) reject(err);
//           else resolve();
//         });
//       });

//       try {

//         const InsertData = await new Promise((resolve, reject) => {
//           const InsertQuery = `
//             INSERT INTO trip_master (
//               user_id, random_id, 
//               trip_image, advertisement_type, captain_name_english, 
//               captain_name_arabic, contact_number, gender, country_id, 
//               boat_id, city_id, pickup_point, max_people, description_english, 
//               description_arabic, idle_hours, coupon_discount, discount, 
//               trip_time, fixed_time, minimum_hours, price_per_hour, 
//               trip_date, dates, free_to_cancel,latitude, longitude, trip_type_id, createtime, updatetime
//             ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

//           const values = [
//             user_id, random_id, 
//             mainImage.filename, advertisement_type, captain_name_english,
//             captain_name_arabic, contact_number, gender, country_id,
//             boat_id, city_id, pickup_point, max_people, description_english, 
//             description_arabic, idle_hours, coupon_discount, discount,
//             trip_time ,fixed_time, minimum_hours, 
//             price_per_hour, trip_date, trip_date , free_to_cancel, latitude, longitude, trip_type_id,
//             currentTime, currentTime
//           ];

//           connection.query(InsertQuery, values, (err, result) => {
//             if (err) reject(err);
//             else resolve(result);
//           });
//         });

//         const trip_id = InsertData.insertId;

//         // Insert trip images (without Promise.all)
//         for (const img of images) {
//           await new Promise((resolve, reject) => {
//             const Insert = `
//               INSERT INTO trip_image_master 
//               (trip_id, image, createtime, updatetime) 
//               VALUES (?,?,?,?)`;

//             connection.query(Insert, 
//               [trip_id, img.filename, currentTime, currentTime], 
//               (err, res) => {
//                 if (err) reject(err);
//                 else resolve(res);
//               });
//           });
//         }


//         const insertItemsFromArray = async (trip_id, type, itemsArray) => {
//           if (!itemsArray || !Array.isArray(itemsArray)) return;

//           for (const item of itemsArray) {
//             await new Promise((resolve, reject) => {
//               const Insert = `
//                 INSERT INTO trip_item_master 
//                 (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                 VALUES (?,?,?,?,?,?,?)`;

//               // Determine the check status and price based on the item type
//               let checked, price;
//               if (type === 0) { // Equipment
//                 checked = item.checkStatus;
//                 price = item.price;
//               } else if (type === 1) { // Food
//                 checked = item.checkStatus;
//                 price = item.price;
//               } else if (type === 2) { // Activity/Entertainment
//                 checked = item.checkEntertainmentStatus;
//                 price = item.entertainmentPrice;
//               } else if (type === 3) { // Destination
//                 checked = item.checkStatus;
//                 price = item.price;
//               }

//               connection.query(Insert, 
//                 [trip_id, type, 
//                  item.equipment_id || item.food_category_id || item.activity_id || item.destination_id, 
//                  checked, price, currentTime, currentTime], 
//                 (err, res) => {
//                   if (err) reject(err);
//                   else resolve(res);
//                 });
//             });
//           }
//         };

//         // Process all item types from arrays
//         if (equipment_arr) {
//           const equipmentArray = typeof equipment_arr === 'string' ? JSON.parse(equipment_arr) : equipment_arr;
//           await insertItemsFromArray(trip_id, 0, equipmentArray);
//         }

//         if (food_arr) {
//           const foodArray = typeof food_arr === 'string' ? JSON.parse(food_arr) : food_arr;
//           await insertItemsFromArray(trip_id, 1, foodArray);
//         }

//         if (activity_arr) {
//           const activityArray = typeof activity_arr === 'string' ? JSON.parse(activity_arr) : activity_arr;
//           await insertItemsFromArray(trip_id, 2, activityArray);
//         }

//         if (destination_arr) {
//           const destinationArray = typeof destination_arr === 'string' ? JSON.parse(destination_arr) : destination_arr;
//           await insertItemsFromArray(trip_id, 3, destinationArray);
//         }

//         // Commit transaction
//         await new Promise((resolve, reject) => {
//           connection.commit(err => {
//             if (err) reject(err);
//             else resolve();
//           });
//         });

//         return response.status(201).json({ 
//           success: true, 
//           msg: languageMessages.TripAdded,
//           trip_id: trip_id
//         });

//       } catch (error) {
//         // Rollback on error
//         await new Promise((resolve, reject) => {
//           connection.rollback(() => {
//             resolve();
//           });
//         });
//         console.error('Transaction error:', error);
//         return response.status(500).json({ 
//           success: false, 
//           msg: languageMessages.internalServerError, 
//           error: error.message ,
//           key :"2"
//         });
//       }
//     }

//     } catch (error) {
//       console.error('Error in addTrip:', error);
//       return response.status(500).json({ 
//         success: false, 
//         msg: languageMessages.internalServerError, 
//         error: error.message ,
//         key :"1"
//       });
//     }
//   }
// }


// };


// const addTrip = async (request, response) => {
//   try {
//     const {
//       captain_name_english, trip_time, user_id, captain_name_arabic, trip_close_time,
//       trip_open_time, fixed_time, max_people, contact_number, discount, coupon_discount,
//       description_english, gender, description_arabic, country_id, city_id, trip_type_id,
//       trip_date_type, advertisement_type, boat_id, pickup_point, latitude, longitude,
//       price_per_hour, minimum_hours, idle_hours, free_to_cancel, trip_date,
//     } = request.body;

//     const desctination_arr = Array.isArray(request.body.desctination_arr) ? request.body.desctination_arr : JSON.parse(request.body.desctination_arr);
//     const entertainment_arr = Array.isArray(request.body.entertainment_arr) ? request.body.entertainment_arr : JSON.parse(request.body.entertainment_arr);
//     const food_arr = Array.isArray(request.body.food_arr) ? request.body.food_arr : JSON.parse(request.body.food_arr);
//     const equipment_arr = Array.isArray(request.body.equipment_arr) ? request.body.equipment_arr : JSON.parse(request.body.equipment_arr);

//     const requiredFields = [
//       "captain_name_english", "trip_time", "user_id", "captain_name_arabic", "max_people",
//       "contact_number", "discount", "coupon_discount", "description_english", "gender",
//       "description_arabic", "country_id", "city_id", "trip_type_id", "trip_date_type",
//       "advertisement_type", "boat_id", "pickup_point", "latitude", "longitude",
//       "price_per_hour", "minimum_hours", "idle_hours", "free_to_cancel", "desctination_arr",
//       "entertainment_arr", "food_arr", "equipment_arr"
//     ];

//     // Check for missing required fields
//     for (let field of requiredFields) {
//       if (!request.body[field]) {
//         return response.status(200).json({ success: false, message: `${field} is required`, data: request.body });
//       }
//     }

//     // Validate trip_time and associated fields
//     if (trip_time === 0) {
//       if (!trip_close_time) return response.status(200).json({ success: false, message: `trip_close_time is required` });
//       if (!trip_open_time) return response.status(200).json({ success: false, message: `trip_open_time is required` });
//     } else if (trip_time === 1) {
//       if (!fixed_time) return response.status(200).json({ success: false, message: `fixed_time is required` });
//     }

//     if (trip_date_type === 1 && !trip_date) {
//       return response.status(200).json({ success: false, message: `trip_date is required` });
//     }

//     // Handle file uploads
//     const images = request.files['image'];
//     if (!images || images.length === 0) {
//       return response.status(200).json({ success: false, message: `Images are required` });
//     }
//     const mainImage = images[0];

//     const random_id = await generateOTP(10);
//     const currentTime = new Date();

//     const InsertQuery = `INSERT INTO trip_master 
//       (user_id, random_id, trip_image, advertisement_type, captain_name_english, 
//       captain_name_arabic, contact_number, gender, country_id, trip_type_id, boat_id, 
//       city_id, pickup_point, latitude, longitude, max_people, description_english, 
//       description_arabic, idle_hours, coupon_discount, discount, trip_time, from_time, 
//       to_time, minimum_hours, price_per_hour, trip_date, dates, free_to_cancel, createtime, 
//       updatetime) 
//       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

//     const values = [
//       user_id, random_id, mainImage ? mainImage.filename : null, advertisement_type, captain_name_english,
//       captain_name_arabic, contact_number, gender, country_id, trip_type_id, boat_id, city_id, pickup_point,
//       latitude, longitude, max_people, description_english, description_arabic, idle_hours, coupon_discount,
//       discount, trip_time, (trip_time == 0 && trip_time != 1 ? trip_open_time : fixed_time), trip_close_time, minimum_hours,
//       price_per_hour, trip_date_type, trip_date, free_to_cancel, currentTime, currentTime
//     ];

//     connection.query(InsertQuery, values, async (error, resultInsert) => {
//       if (error) {
//         return response.status(500).json({ success: false, message: error.message, key: "1" });
//       }

//       if (resultInsert.affectedRows !== 0) {
//         const trip_id = resultInsert.insertId;

//         try {
//           // Insert images
//           await Promise.all(images.map(img => {
//             const insertImageQuery = `INSERT INTO trip_image_master (trip_id, image, createtime, updatetime) 
//                                       VALUES (?,?,NOW(),NOW())`;
//             return new Promise((resolve, reject) => {
//               connection.query(insertImageQuery, [trip_id, img.filename], (err, res) => {
//                 if (err) {
//                   reject(err);
//                 } else {
//                   resolve(res);
//                 }
//               });
//             });
//           }));

//           const insertItems = async (arr, type) => {
//             await Promise.all(arr.map(item => {
//               const insertItemQuery = `INSERT INTO trip_item_master (trip_id, type, item_id, checked, price, createtime, updatetime) 
//                 VALUES (?,?,?,?,?,NOW(),NOW())`;
//               return new Promise((resolve, reject) => {
//                 connection.query(insertItemQuery, [trip_id, type, item.item_id, item.checkStatus, item.price], (err, res) => {
//                   if (err) {
//                     reject(err);
//                   } else {
//                     resolve(res);
//                   }
//                 });
//               });
//             }));
//           };

//           await insertItems(desctination_arr, 3);
//           await insertItems(entertainment_arr, 2);
//           await insertItems(food_arr, 1);
//           await insertItems(equipment_arr, 0);

//           return response.status(200).json({ success: true, message: "Trip created successfully" });
//         } catch (err) {
//           console.error("Error during insertions:", err);
//           return response.status(500).json({ success: false, message: "Error during insertions", error: err.message });
//         }
//       } else {
//         return response.status(200).json({ success: false, msg: "Trip creation unsuccessful" });
//       }
//     });

//   } catch (error) {
//     console.error("Error:", error);
//     return response.status(500).json({ success: false, msg: "Internal server error", error: error.message });
//   }
// };

const addTrip = async (request, response) => {
  try {
    // Extract all fields from request body
    const {
      captain_name_english, trip_time, user_id, captain_name_arabic, trip_close_time,
      trip_open_time, fixed_time, max_people, contact_number, discount, coupon_discount,
      description_english, gender, description_arabic, country_id, city_id, trip_type_id,
      trip_date_type, advertisement_type, boat_id, pickup_point, latitude, longitude,
      price_per_hour, minimum_hours, idle_hours, free_to_cancel, trip_date,
    } = request.body;

    // Dynamic addon fields handling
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

    // Required fields validation
    const requiredFields = [
      "captain_name_english", "trip_time", "user_id", "captain_name_arabic", "max_people",
      "contact_number", "discount", "coupon_discount", "description_english", "gender",
      "description_arabic", "country_id", "city_id", "trip_type_id", "trip_date_type",
      "advertisement_type", "boat_id", "pickup_point", "latitude", "longitude",
      "price_per_hour", "minimum_hours", "idle_hours", "free_to_cancel"
    ];

    // Check for missing required fields
    for (let field of requiredFields) {
      if (!request.body[field]) {
        return response.status(200).json({
          success: false,
          message: `${field} is required`,
          data: request.body
        });
      }
    }

    // Validate trip_time fields
    if (trip_time === 0) {
      if (!trip_close_time) return response.status(200).json({
        success: false,
        message: `trip_close_time is required when trip_time is 0`
      });
      if (!trip_open_time) return response.status(200).json({
        success: false,
        message: `trip_open_time is required when trip_time is 0`
      });
    } else if (trip_time === 1) {
      if (!fixed_time) return response.status(200).json({
        success: false,
        message: `fixed_time is required when trip_time is 1`
      });
    }

    // Validate trip_date_type
    if (trip_date_type === 1 && !trip_date) {
      return response.status(200).json({
        success: false,
        message: `trip_date is required when trip_date_type is 1`
      });
    }

    // Handle file uploads
    const images = request.files?.image;
    if (!images || images.length === 0) {
      return response.status(200).json({
        success: false,
        message: `At least one image is required`
      });
    }
    const mainImage = images[0];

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
      updatetime) 
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

    const values = [
      user_id,
      random_id,
      mainImage.filename,
      advertisement_type,
      captain_name_english,
      captain_name_arabic,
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
      (trip_time == 0 ? trip_open_time : fixed_time),
      trip_close_time,
      minimum_hours,
      price_per_hour,
      trip_date_type,
      trip_date,
      free_to_cancel,
      currentTime,
      currentTime
    ];

    // Start database transaction
    connection.beginTransaction(async (beginErr) => {
      if (beginErr) {
        return response.status(200).json({
          success: false,
          message: "Transaction failed to start",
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
                message: error.message,
                key: "1"
              });
            });
          }

          if (resultInsert.affectedRows === 0) {
            return connection.rollback(() => {
              response.status(200).json({
                success: false,
                message: "Trip creation unsuccessful"
              });
            });
          }

          const trip_id = resultInsert.insertId;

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

            // Insert addon items into trip_addon_master
            const addonInsertPromises = [];

            for (const [addonType, items] of Object.entries(addonSubCategories)) {
              // Filter checked items only
              const checkedItems = items.filter(item => item.checkStatus === 1 || item.checked === 1);

              checkedItems.forEach(item => {
                addonInsertPromises.push(
                  new Promise((resolve, reject) => {
                    connection.query(
                      `INSERT INTO trip_addon_master 
                      (addon_id, addon_subcategory_id, trip_id, price, createtime, updatetime) 
                      VALUES (?, ?, ?, ?, NOW(), NOW())`,
                      [
                        item.addon_id || 0, // Default to 0 if not provided
                        item.addon_subcategory_id || item.item_id,
                        trip_id,
                        item.price || 0
                      ],
                      (err, res) => err ? reject(err) : resolve(res)
                    );
                  })
                );
              });
            }

            await Promise.all(addonInsertPromises);

            // Commit transaction if all inserts succeeded
            connection.commit((commitErr) => {
              if (commitErr) {
                return connection.rollback(() => {
                  response.status(200).json({
                    success: false,
                    message: "Transaction commit failed",
                    error: commitErr.message
                  });
                });
              }

              response.status(200).json({
                success: true,
                message: "Trip created successfully",
                trip_id: trip_id
              });
            });

          } catch (insertError) {
            connection.rollback(() => {
              console.error("Error during insertions:", insertError);
              response.status(200).json({
                success: false,
                message: "Error during insertions",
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
            message: "Transaction failed",
            error: transactionError.message
          });
        });
      }
    });

  } catch (error) {
    console.error("Error:", error);
    response.status(200).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};


const editTrip = async (request, response) => {
  try {
    const {
      captain_name_english, trip_time, captain_name_arabic, trip_close_time,
      trip_open_time, fixed_time, max_people, contact_number, discount, coupon_discount,
      description_english, gender, description_arabic, country_id, city_id, trip_type_id,
      trip_date_type, advertisement_type, boat_id, pickup_point, latitude, longitude,
      price_per_hour, minimum_hours, idle_hours, free_to_cancel, trip_date, trip_id
    } = request.body;

    const desctination_arr = Array.isArray(request.body.desctination_arr) ? request.body.desctination_arr : JSON.parse(request.body.desctination_arr);
    const entertainment_arr = Array.isArray(request.body.entertainment_arr) ? request.body.entertainment_arr : JSON.parse(request.body.entertainment_arr);
    const food_arr = Array.isArray(request.body.food_arr) ? request.body.food_arr : JSON.parse(request.body.food_arr);
    const equipment_arr = Array.isArray(request.body.equipment_arr) ? request.body.equipment_arr : JSON.parse(request.body.equipment_arr);

    const requiredFields = [
      "captain_name_english", "trip_time", "captain_name_arabic", "max_people",
      "contact_number", "discount", "coupon_discount", "description_english", "gender",
      "description_arabic", "country_id", "city_id", "trip_type_id", "trip_date_type",
      "advertisement_type", "boat_id", "pickup_point", "latitude", "longitude",
      "price_per_hour", "minimum_hours", "idle_hours", "free_to_cancel", "desctination_arr",
      "entertainment_arr", "food_arr", "equipment_arr", "trip_id"
    ];

    for (let field of requiredFields) {
      if (!request.body[field]) {
        return response.status(200).json({ success: false, message: `${field} is required`, data: request.body });
      }
    }

    if (trip_time === 0) {
      if (!trip_close_time) return response.status(200).json({ success: false, message: `trip_close_time is required` });
      if (!trip_open_time) return response.status(200).json({ success: false, message: `trip_open_time is required` });
    } else if (trip_time === 1) {
      if (!fixed_time) return response.status(200).json({ success: false, message: `fixed_time is required` });
    }

    if (trip_date_type === 1 && !trip_date) {
      return response.status(200).json({ success: false, message: `trip_date is required` });
    }

    // Handle file uploads
    const images = request.files['image'];
    const mainImage = images ? images[0] : null;

    const random_id = await generateOTP(10);
    const currentTime = new Date();

    // const UpdateQuery = `UPDATE trip_master SET random_id=?, ${images ? `trip_image=${mainImage.filename}` : ""} advertisement_type=?, captain_name_english=?, captain_name_arabic=?, contact_number=?, gender=?, country_id=?, trip_type_id=?, boat_id=?, city_id=?, pickup_point=?, latitude=?, longitude=?, max_people=?, description_english=?, description_arabic=?, idle_hours=?, coupon_discount=?, discount=?, trip_time=?, from_time=?, to_time=?, minimum_hours=?, price_per_hour=?, trip_date=?, dates=?, free_to_cancel=?, updatetime=? WHERE trip_id=? AND delete_flag = 0`;

    // const values = [random_id, advertisement_type, captain_name_english, captain_name_arabic, contact_number, gender, country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, longitude, max_people, description_english, description_arabic, idle_hours, coupon_discount, discount, trip_time, (trip_time == 0 && trip_time != 1 ? trip_open_time : fixed_time), trip_close_time, minimum_hours, price_per_hour, trip_date_type, trip_date, free_to_cancel, currentTime, trip_id];

    const UpdateQuery = `UPDATE trip_master SET random_id=?, 
    ${images ? `trip_image=?,` : ""} 
    advertisement_type=?, captain_name_english=?, captain_name_arabic=?, contact_number=?, 
    gender=?, country_id=?, trip_type_id=?, boat_id=?, city_id=?, pickup_point=?, latitude=?, 
    longitude=?, max_people=?, description_english=?, description_arabic=?, idle_hours=?, 
    coupon_discount=?, discount=?, trip_time=?, from_time=?, to_time=?, minimum_hours=?, 
    price_per_hour=?, trip_date=?, dates=?, free_to_cancel=?, updatetime=? 
    WHERE trip_id=? AND delete_flag = 0`;

    const values = [
      random_id,
      ...(images ? [mainImage.filename] : []), // Add trip_image only if images exist
      advertisement_type, captain_name_english, captain_name_arabic, contact_number, gender,
      country_id, trip_type_id, boat_id, city_id, pickup_point, latitude, longitude, max_people,
      description_english, description_arabic, idle_hours, coupon_discount, discount, trip_time,
      (trip_time == 0 && trip_time != 1 ? trip_open_time : fixed_time), trip_close_time,
      minimum_hours, price_per_hour, trip_date_type, trip_date, free_to_cancel, currentTime,
      trip_id
    ];

    connection.query(UpdateQuery, values, async (error, resultInsert) => {
      if (error) {
        return response.status(500).json({ success: false, message: error.message, key: "1" });
      }

      if (resultInsert.affectedRows !== 0) {
        try {

          if (images && images.length > 0) {
            await Promise.all(images.map(img => {
              const insertImageQuery = `INSERT INTO trip_image_master (trip_id, image, createtime, updatetime) VALUES (?,?,NOW(),NOW())`;
              return new Promise((resolve, reject) => {
                connection.query(insertImageQuery, [trip_id, img.filename], (err, res) => {
                  if (err) reject(err);
                  else resolve(res);
                });
              });
            }));
          }

          const deleteItems = async () => {
            const deleteItemQuery = `UPDATE trip_item_master SET delete_flag = 1, updatetime = NOW() WHERE trip_id = ?`;
            return new Promise((resolve, reject) => {
              connection.query(deleteItemQuery, [trip_id], (err, res) => {
                if (err) reject(err);
                else resolve(res);
              });
            });
          };
          await deleteItems();


          const insertItems = async (arr, type) => {
            if (arr && arr.length > 0) {
              await Promise.all(arr.map(item => {
                const insertItemQuery = `INSERT INTO trip_item_master (trip_id, type, item_id, checked, price, createtime, updatetime) 
                  VALUES (?,?,?,?,?,NOW(),NOW())`;
                return new Promise((resolve, reject) => {
                  connection.query(insertItemQuery, [trip_id, type, item.item_id, item.checkStatus, item.price], (err, res) => {
                    if (err) reject(err);
                    else resolve(res);
                  });
                });
              }));
            }
          };


          await insertItems(desctination_arr, 3);
          await insertItems(entertainment_arr, 2);
          await insertItems(food_arr, 1);
          await insertItems(equipment_arr, 0);

          return response.status(200).json({ success: true, message: "Trip Updated successfully" });

        } catch (err) {
          console.error("Error during insertions:", err);
          return response.status(500).json({ success: false, message: "Error during Updated Trip", error: err.message });
        }
      } else {
        return response.status(200).json({ success: false, msg: "Trip Updated unsuccessful" });
      }

    });

  } catch (error) {
    console.error("Error:", error);
    return response.status(500).json({ success: false, msg: "Internal server error", error: error.message });
  }
};


// edit trip details
// const editTrip = async (request, response) => {
//   const { 
//     trip_id,
//     user_id, 
//     trip_name_english, 
//     trip_name_arabic, 
//     advertisement_type, 
//     captain_name_english, 
//     captain_name_arabic, 
//     contact_number, 
//     gender, 
//     country_id, 
//     trip_type_id, 
//     boat_id, 
//     city_id, 
//     pickup_point, 
//     latitude, 
//     longitude, 
//     max_people, 
//     description_english, 
//     description_arabic,  
//     coupon_discount, 
//     discount, 
//     trip_time, 
//     price_per_hour, 
//     minimum_hours, 
//     idle_hours, 
//     trip_date, 
//     from_time, 
//     to_time, 
//     dates,
//     free_to_cancel,
//     equipmentId, 
//     equipmentPrice, 
//     equipmentChecked,
//     foodId, 
//     foodPrice, 
//     foodChecked,
//     activityId, 
//     activityPrice, 
//     activityChecked,
//     destinationId, 
//     destinationPrice, 
//     destinationCheck
//   } = request.body;

//   try {
//     // Validate required fields
//     const requiredFields = [
//       'trip_id',
//       'user_id', 
//       'trip_name_english', 
//       'trip_name_arabic', 
//       'advertisement_type',
//       'captain_name_english', 
//       'captain_name_arabic', 
//       'contact_number', 
//       'gender',
//       'country_id', 
//       'trip_type_id', 
//       'boat_id', 
//       'city_id', 
//       'pickup_point',
//       'latitude', 
//       'longitude', 
//       'max_people', 
//       'description_english',
//       'description_arabic', 
//       'coupon_discount', 
//       'discount', 
//       'trip_time',
//       'price_per_hour', 
//       'minimum_hours', 
//       'idle_hours', 
//       'trip_date',
//       'free_to_cancel'
//     ];

//     for (const field of requiredFields) {
//       if (!request.body[field]) {
//         return response.status(200).json({ 
//           success: false, 
//           msg: languageMessages.msg_empty_param, 
//           key: field 
//         });
//       }
//     }

//     // Check user exists and is active
//     const [CheckUser] = await new Promise((resolve, reject) => {
//       const check = "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
//       connection.query(check, [user_id], (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });

//     if (!CheckUser) {
//       return response.status(404).json({ 
//         success: false, 
//         msg: languageMessages.msgDataNotFound 
//       });
//     }

//     if (CheckUser.active_flag === 0) {
//       return response.status(403).json({ 
//         success: false, 
//         msg: languageMessages.accountdeactivated, 
//         active_flag: 0 
//       });
//     }

//     // Check trip exists and belongs to user
//     const [CheckTrip] = await new Promise((resolve, reject) => {
//       const check = "SELECT trip_id FROM trip_master WHERE trip_id = ? AND user_id = ? AND delete_flag = 0";
//       connection.query(check, [trip_id, user_id], (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });

//     if (!CheckTrip) {
//       return response.status(404).json({ 
//         success: false, 
//         msg: languageMessages.msgDataNotFound 
//       });
//     }

//     const currentTime = new Date();
//     let mainImageFilename = null;
//     const images = request.files?.['image'] || [];

//     // Start transaction
//     await new Promise((resolve, reject) => {
//       connection.beginTransaction(err => {
//         if (err) reject(err);
//         else resolve();
//       });
//     });

//     try {
//       // Update trip master record
//       if (images.length > 0) {
//         mainImageFilename = images[0].filename;
//       }

//       const updateQuery = `
//         UPDATE trip_master SET
//           trip_name_english = ?,
//           trip_name_arabic = ?,
//           ${mainImageFilename ? 'trip_image = ?,' : ''}
//           advertisement_type = ?,
//           captain_name_english = ?,
//           captain_name_arabic = ?,
//           contact_number = ?,
//           gender = ?,
//           country_id = ?,
//           trip_type_id = ?,
//           boat_id = ?,
//           city_id = ?,
//           pickup_point = ?,
//           latitude = ?,
//           longitude = ?,
//           max_people = ?,
//           description_english = ?,
//           description_arabic = ?,
//           idle_hours = ?,
//           coupon_discount = ?,
//           discount = ?,
//           trip_time = ?,
//           from_time = ?,
//           to_time = ?,
//           minimum_hours = ?,
//           price_per_hour = ?,
//           trip_date = ?,
//           dates = ?,
//           destination_id = ?,
//           free_to_cancel = ?,
//           updatetime = ?
//         WHERE trip_id = ? AND user_id = ?`;

//       const values = [
//         trip_name_english,
//         trip_name_arabic,
//         ...(mainImageFilename ? [mainImageFilename] : []),
//         advertisement_type,
//         captain_name_english,
//         captain_name_arabic,
//         contact_number,
//         gender,
//         country_id,
//         trip_type_id,
//         boat_id,
//         city_id,
//         pickup_point,
//         latitude,
//         longitude,
//         max_people,
//         description_english,
//         description_arabic,
//         idle_hours,
//         coupon_discount,
//         discount,
//         trip_time,
//         from_time || null,
//         to_time || null,
//         minimum_hours,
//         price_per_hour,
//         trip_date,
//         dates || null,
//         destinationId,
//         free_to_cancel,
//         currentTime,
//         trip_id,
//         user_id
//       ];

//       await new Promise((resolve, reject) => {
//         connection.query(updateQuery, values, (err, result) => {
//           if (err) reject(err);
//           else resolve(result);
//         });
//       });

//       // Handle images if uploaded
//       if (images.length > 0) {
//         // Delete existing images (optional)
//         await new Promise((resolve, reject) => {
//           connection.query(
//             "DELETE FROM trip_image_master WHERE trip_id = ?",
//             [trip_id],
//             (err, result) => {
//               if (err) reject(err);
//               else resolve(result);
//             }
//           );
//         });

//         // Insert new images
//         // await Promise.all(images.map(img => {
//         //   return new Promise((resolve, reject) => {
//         //     const Insert = `
//         //       INSERT INTO trip_image_master 
//         //       (trip_id, image, createtime, updatetime) 
//         //       VALUES (?,?,?,?)`;

//         //     connection.query(Insert, 
//         //       [trip_id, img.filename, currentTime, currentTime], 
//         //       (err, res) => {
//         //         if (err) reject(err);
//         //         else resolve(res);
//         //       });
//         //   });
//         // })
//       }

//       // Handle items - first delete existing
//       await new Promise((resolve, reject) => {
//         connection.query(
//           "DELETE FROM trip_item_master WHERE trip_id = ?",
//           [trip_id],
//           (err, result) => {
//             if (err) reject(err);
//             else resolve(result);
//           }
//         );
//       });

//       // Helper function to insert items (same as in addTrip)
//       const insertItems = async (trip_id, type, ids, prices, checks) => {
//         if (!ids || !prices || !checks) return;

//         const idArr = ids.split(',');
//         const priceArr = prices.split(',');
//         const checkArr = checks.split(',');

//         if (idArr.length !== priceArr.length || idArr.length !== checkArr.length) {
//           throw new Error(`Invalid ${type} data: arrays must be same length`);
//         }

//         await Promise.all(idArr.map((item, i) => {
//           return new Promise((resolve, reject) => {
//             const Insert = `
//               INSERT INTO trip_item_master 
//               (trip_id, type, item_id, checked, price, createtime, updatetime) 
//               VALUES (?,?,?,?,?,?,?)`;

//             connection.query(Insert, 
//               [trip_id, type, item, checkArr[i], priceArr[i], 
//               currentTime, currentTime], 
//               (err, res) => {
//                 if (err) reject(err);
//                 else resolve(res);
//               });
//           });
//         }));
//       };

//       // Re-insert all items
//       await insertItems(trip_id, 0, equipmentId, equipmentPrice, equipmentChecked);
//       await insertItems(trip_id, 1, foodId, foodPrice, foodChecked);
//       await insertItems(trip_id, 2, activityId, activityPrice, activityChecked);
//       await insertItems(trip_id, 3, destinationId, destinationPrice, destinationCheck);

//       // Commit transaction
//       await new Promise((resolve, reject) => {
//         connection.commit(err => {
//           if (err) reject(err);
//           else resolve();
//         });
//       });

//       return response.status(200).json({ 
//         success: true, 
//         msg: languageMessages.TripUpdated,
//         trip_id: trip_id
//       });

//     } catch (error) {
//       // Rollback on error
//       await new Promise((resolve, reject) => {
//         connection.rollback(() => {
//           resolve();
//         });
//       });
//       throw error;
//     }

//   } catch (error) {
//     console.error('Error in editTrip:', error);
//     return response.status(500).json({ 
//       success: false, 
//       msg: languageMessages.internalServerError, 
//       error: error.message 
//     });
//   }
// };


// view trip details by Id
const viewTripDetails = async (request, response) => {
  const { trip_id } = request.query;

  try {
    if (!trip_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_id' })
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
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }

    let ViewTrip = await new Promise((resolve, reject) => {
      let tripQuery = "SELECT tm.trip_type_id, tm.trip_id,tm.country_id,tm.city_id, tm.user_id, tm.trip_name_english, tm.trip_image, tm.advertisement_type, tm.captain_name_english,tm.captain_name_arabic,tm.contact_number,tm.description_arabic, tm.gender, tm.country_id, tm.trip_type_id, tm.boat_id, tm.city_id, tm.pickup_point,tm.max_people, tm.description_english,tm.coupon_discount, tm.discount, tm.trip_time, tm.from_time, tm.to_time, tm.price_per_hour, tm.minimum_hours, tm.idle_hours, tm.trip_date, tm.dates, tm.destination_id, tm.free_to_cancel,tm.createtime , cm.country_name, ci.city_name, ttm.name_english AS trip_type_name, bm.boat_name_english FROM trip_master tm JOIN country_master cm ON tm.country_id = cm.country_id JOIN city_master ci ON tm.city_id = ci.city_id JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id WHERE tm.delete_flag = 0 AND tm.trip_id = ?";
      connection.query(tripQuery, [trip_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });


    if (ViewTrip.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, trip_arr: [] })
    }

    let tripImages = await new Promise((resolve, reject) => {
      let imageQuery = "SELECT trip_image_id , image FROM trip_image_master WHERE trip_id = ?";
      connection.query(imageQuery, [trip_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });

    // console.log("tripImages : ", tripImages);

    let tripItems = await new Promise((resolve, reject) => {
      let imageQuery = "SELECT trip_item_id, type ,item_id, quantity, price,checked FROM trip_item_master WHERE trip_id = ? AND delete_flag = 0";
      connection.query(imageQuery, [trip_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });


    var equipment = [];
    var food = [];
    var activity = [];
    var destination = [];

    if (tripItems.length > 0) {
      for (let data of tripItems) {
        if (data.type == 0) {
          var equipment_data = await getEquipmentData(data.item_id, data.quantity, data.price, data.checked);
          equipment_data != "NA" ? equipment.push(equipment_data) : "";
        }
        if (data.type == 1) {
          var food_data = await getFoodData(data.item_id, data.quantity, data.price, data.checked);
          food_data != "NA" ? food.push(food_data) : "";
        }
        if (data.type == 2) {
          var activity_data = await getActivityData(data.item_id, data.quantity, data.price, data.checked);
          (activity_data != "NA") ? activity.push(activity_data) : '';
        }
        if (data.type == 3) {
          var destination_data = await getDestination(data.item_id, data.quantity, data.price, data.checked);
          (destination_data != "NA") ? destination.push(destination_data) : '';
        }
      }

      equipment = await Promise.all(equipment);
      food = await Promise.all(food);
      activity = await Promise.all(activity);
      destination = await Promise.all(destination);
    }

    let trip_arr = [];
    let data = ViewTrip[0];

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
      trip_time: data.trip_time,
      trip_time_label: "0 = open time , 1 = fixed time",
      from_time: data.from_time,
      to_time: data.to_time,
      price_per_hour: data.price_per_hour,
      minimum_hours: data.minimum_hours,
      idle_hours: data.idle_hours,
      trip_date: data.trip_date,
      dates: data.dates,
      free_to_cancel: data.free_to_cancel,
      country_id: data.country_id,
      city_id: data.city_id,
      boat_id: data.boat_id,
      trip_type_id: data.trip_type_id,
      country_name: data.country_name,
      city_name: data.city_name,
      trip_type_name: data.trip_type_name,
      boat_name_english: data.boat_name_english,
      description_english: data.description_english,
      createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
      tripImages: tripImages ? tripImages : 'NA',
      equipment: equipment,
      food: food,
      activity: activity,
      destination: destination
    });
    return response.status(200).json({ success: true, msg: languageMessages.msgDataNotFound, trip_arr: trip_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}


// delete trip
const deleteTrip = async (request, response) => {

  const { trip_id } = request.body;
  try {
    if (!trip_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'trip_id' })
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
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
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
      return response.status(200).json({ success: false, msg: languageMessages.tripDeleteError })
    }
    return response.status(200).json({ success: true, msg: languageMessages.tripDeletesuccessfully })

  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}

// fetch all SubAdmin API
const fetchSubAdmin = async (request, response) => {
  try {
    let fetchAdmin = await new Promise((resolve, reject) => {
      let fetch = "SELECT user_id, name, email, image, createtime FROM user_master WHERE delete_flag = 0 AND user_type = 4 ORDER BY createtime DESC";
      connection.query(fetch, async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (fetchAdmin.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, subadmin_arr: [] })
    }
    let subadmin_arr = [];

    for (let data of fetchAdmin) {
      subadmin_arr.push({
        user_id: data.user_id,
        name: data.name,
        email: data.email,
        image: data.image,
        createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
      })
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, subadmin_arr: subadmin_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}

//fetch sub admin by id 
const fetchSubAdminById = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    let fetchAdmin = await new Promise((resolve, reject) => {
      let fetch = "SELECT user_id, name, email, image, privileges FROM user_master WHERE delete_flag = 0 AND user_type = 4 AND user_id = ? ORDER BY createtime DESC";
      connection.query(fetch, [user_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });
    if (fetchAdmin.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, result: {} })
    }

    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, result: fetchAdmin[0] })



  } catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}


// delete SubAdmin API
const deleteSubAdmin = async (request, response) => {
  const { user_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
    }
    let checkUser = await new Promise((resolve, reject) => {
      let check = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND user_id = ? AND user_type = 4";
      connection.query(check, [user_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }
    let DeleteUser = await new Promise((resolve, reject) => {
      let addQuery = "UPDATE user_master SET delete_flag = 1 WHERE user_id = ?";
      connection.query(addQuery, [user_id], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (DeleteUser.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '1', error: error.message })
    }
    return response.status(200).json({ success: true, msg: "Sub Admin Deleted Successfully" })
  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}
// add Sub Admin
const addSubAdmin = async (request, response) => {
  const { name, email, password, privileges, action } = request.body;
  try {
    if (!name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'name' })
    }
    if (!email) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'email' })
    }
    if (!password) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'password' })
    }

    let image = request.file ? request.file.filename : null;

    let checkExist = await new Promise((resolve, reject) => {
      let checkQuery = "SELECT user_id FROM user_master WHERE email = ? AND user_type = 4";
      connection.query(checkQuery, [email], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (checkExist.length > 0) {
      return response.status(200).json({ success: false, msg: "sub Admin Already Exist", key: 'Exist' })
    }

    const new_pass = await hashPassword(password);
    // const privilegeString = privileges.join(",");

    let addAdmin = await new Promise((resolve, reject) => {
      let addQuery = "INSERT INTO user_master (name, email, password ,user_type, image, privileges, createtime , updatetime) VALUES (?,?,?,?,?,?, NOW(), NOW())";
      connection.query(addQuery, [name, email, new_pass, 4, image, privileges], async (error, result) => {
        if (error) {
          reject(error);
        }
        else {
          resolve(result)
        }
      })
    });
    if (addAdmin.affectedRows == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
    }
    else {
      const title = "Account Created SubAdmin";
      const app_name = "MyBoat";
      const app_logo = "https://meribhiapp.com/2025/my_boat/server/logo/Frame%201707480073.png";
      const link = "https://meribhiapp.com/2025/my_boat/subadmin/"
      const SubAdminame = name;
      const SubAdminemail = email;
      const SubAdminpassword = password;
      const mailRes = await mailerAccountSubAdminCreate(
        title,
        app_name,
        app_logo,
        SubAdminame,
        SubAdminemail,
        SubAdminpassword,
        link
      );
      if (mailRes.status === "yes") {
        return response.status(200).json({ success: true, msg: "Sub Admin Created" })
      } else {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, key: '2' })
      }
    }



  }
  catch (error) {
    return response.status(200).status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
  }
}




// Edit sub admin
const editSubAdmin = async (request, response) => {
  const { user_id, email, password, privileges, name } = request.body;

  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
    }

    const checkkUser = 'SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0';
    connection.query(checkkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, err: err.message });
      }
      if (res.length == 0) {
        return response.status(200).json({ success: false, msg: languageMessages.msgUserNotFound });
      }

      const checkEmail = 'SELECT email FROM user_master WHERE email = ? AND user_id != ? AND delete_flag = 0';
      connection.query(checkEmail, [email, user_id], async (err1, res1) => {
        if (err1) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: err1.message });
        }

        if (res1.length > 0) {
          return response.status(200).json({ success: false, msg: "Email already exists", key: 'Exists' });
        }

        let image = request.file ? request.file.filename : null;
        let updateData = [];
        let updateQuery = "UPDATE user_master SET ";
        let queryParams = [];

        if (name) {
          updateQuery += "name = ?, ";
          queryParams.push(name);
        }

        if (email) {
          updateQuery += "email = ?, ";
          queryParams.push(email);
        }

        if (password) {
          const new_pass = await hashPassword(password);
          updateQuery += "password = ?, ";
          queryParams.push(new_pass);
        }

        if (privileges) {
          updateQuery += "privileges = ?, ";
          queryParams.push(privileges);
        }

        if (image) {
          updateQuery += "image = ?, ";
          queryParams.push(image);
        }

        updateQuery += "updatetime = NOW() WHERE user_id = ? AND delete_flag = 0";
        queryParams.push(user_id);

        connection.query(updateQuery, queryParams, async (err2, res2) => {
          if (err2) {
            return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: err2.message });
          }

          if (res2.affectedRows == 0) {
            return response.status(200).json({ success: false, msg: languageMessages.internalServerError });
          } else {
            return response.status(200).json({ success: true, msg: "Sub Admin Updated Successfully" });
          }
        });
      });
    });
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
  }
}






const deleteTripImage = async (request, response) => {
  const { image_id } = request.body;
  try {
    if (!image_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'image_id' })
    }
    var InsertData = `UPDATE trip_image_master SET delete_flag = 1, updatetime = NOW() WHERE delete_flag = 0 AND trip_image_id = ?`;
    var value = [image_id];

    connection.query(InsertData, value, async (InsertError, InsertResult) => {
      if (InsertError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: InsertError.message });
      }
      if (InsertResult.affectedRows == 0) {
        return response.status(200).json({ success: false, msg: "Image deleted unsuccess", key: '1' });
      } else {
        return response.status(200).json({ success: true, msg: "Image delete success" });
      }
    });
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}

// const addUnavailability = async (request,response) => {
//   const {user_id,date,boat_id,from_time,to_time} = request.body;
//   try {
//     if (!user_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' })
//     }
//     if (!date) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'date' })
//     }
//     if (!boat_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' })
//     }
//     if (!from_time) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'from_time' })
//     }
//     if (!to_time) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'to_time' })
//     }

//     var addUnavailabilitysql = "INSERT INTO unavailability_master(user_id, date, boat_id, from_time, to_time, createtime, updatetime) VALUES ('?,?,?,?,?,NOW(),NOW()')";
//     connection.query(addUnavailabilitysql,[user_id,date,boat_id,from_time,to_time],async (error,result) => {
//       if(error) {
//         return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
//       }
//       if(result.affectedRow > 0) {
//         return response.status(200).json({ success: false, msg: "Unavailability Added Successfully" })
//       } else {
//         return response.status(200).json({ success: false, msg: "Unavailability Added UnSuccessfully" })
//       }
//     })
//   } catch (error) {
//     return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
//   }
// }

// const addUnavailability = async (request, response) => {
//   const { user_id, date, boat_id, from_time, to_time } = request.body;

//   try {
//     if (!user_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
//     }
//     if (!date) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'date' });
//     }
//     if (!boat_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
//     }
//     if (!from_time) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'from_time' });
//     }
//     if (!to_time) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'to_time' });
//     }

//     const addUnavailabilitySql = `
//       INSERT INTO unavailability_master (user_id, date, boat_id, from_time, to_time, createtime, updatetime)
//       VALUES (?, ?, ?, ?, ?, NOW(), NOW())
//     `;

//     connection.query(addUnavailabilitySql, [user_id, date, boat_id, from_time, to_time], (error, result) => {
//       if (error) {
//         return response.status(200).json({
//           success: false,
//           msg: languageMessages.internalServerError,
//           error: error.message,
//           key: '2'
//         });
//       }

//       if (result.affectedRows > 0) {
//         return response.status(200).json({
//           success: true,
//           msg: "Unavailability Added Successfully"
//         });
//       } else {
//         return response.status(200).json({
//           success: false,
//           msg: "Unavailability Add Unsuccessful"
//         });
//       }
//     });

//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessages.internalServerError,
//       error: error.message,
//       key: '2'
//     });
//   }
// };

const addUnavailability = async (request, response) => {
  const { user_id, date, boat_id, from_time, to_time, type } = request.body;

  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
    }
    if (!date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'date' });
    }
    if (!boat_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
    }
    if (type === '1') {
      if (!from_time) {
        return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'from_time' });
      }
      if (!to_time) {
        return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'to_time' });
      }
    }

    const addUnavailabilitySql = `
      INSERT INTO unavailability_master 
      (user_id, date, boat_id, from_time, to_time, type, createtime, updatetime)
      VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    // For full day (type 0), set default times
    const fromTime = type === '0' ? '00:00:00' : from_time;
    const toTime = type === '0' ? '23:59:59' : to_time;

    connection.query(addUnavailabilitySql,
      [user_id, date, boat_id, fromTime, toTime, type],
      (error, result) => {
        if (error) {
          return response.status(200).json({
            success: false,
            msg: languageMessages.internalServerError,
            error: error.message,
            key: '2'
          });
        }

        if (result.affectedRows > 0) {
          return response.status(200).json({
            success: true,
            msg: "Unavailability Added Successfully"
          });
        } else {
          return response.status(200).json({
            success: false,
            msg: "Unavailability Add Unsuccessful"
          });
        }
      });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
      key: '2'
    });
  }
};


// const editUnavailability = async (request, response) => {
//   const { user_id, date, boat_id, from_time, to_time, unavailability_id } = request.body;

//   try {
//     // Required field checks
//     if (!user_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
//     }
//     if (!unavailability_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'unavailability_id' });
//     }
//     if (!date) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'date' });
//     }
//     if (!boat_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
//     }

//     if (!from_time) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'from_time' });
//     }
//     if (!to_time) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'to_time' });
//     }

//     // Update query
//     const updateSql = `
//       UPDATE unavailability_master
//       SET user_id = ?, date = ?, boat_id = ?, from_time = ?, to_time = ?, updatetime = NOW()
//       WHERE unavailability_id = ?
//     `;

//     const updateParams = [
//       user_id,
//       date,
//       boat_id,

//       from_time,
//       to_time,
//       unavailability_id
//     ];

//     connection.query(updateSql, updateParams, async (error, result) => {
//       if (error) {
//         return response.status(200).json({
//           success: false,
//           msg: languageMessages.internalServerError,
//           error: error.message,
//           key: '2'
//         });
//       }

//       if (result.affectedRows > 0) {
//         return response.status(200).json({
//           success: true,
//           msg: "Unavailability Updated Successfully"
//         });
//       } else {
//         return response.status(200).json({
//           success: false,
//           msg: "No record updated. Please check the unavailability_id."
//         });
//       }
//     });
//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessages.internalServerError,
//       error: error.message,
//       key: '2'
//     });
//   }
// };


const editUnavailability = async (request, response) => {
  const { user_id, date, boat_id, from_time, to_time, unavailability_id, type } = request.body;

  try {
    // Required field checks
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'user_id' });
    }
    if (!unavailability_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'unavailability_id' });
    }
    if (!date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'date' });
    }
    if (!boat_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'boat_id' });
    }
    if (type === '1') {
      if (!from_time) {
        return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'from_time' });
      }
      if (!to_time) {
        return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'to_time' });
      }
    }

    // Set default times for full day unavailability
    const fromTime = type === '0' ? '00:00:00' : from_time;
    const toTime = type === '0' ? '23:59:59' : to_time;

    // Update query
    const updateSql = `
      UPDATE unavailability_master
      SET 
        user_id = ?, 
        date = ?, 
        boat_id = ?, 
        from_time = ?, 
        to_time = ?, 
        type = ?,
        updatetime = NOW()
      WHERE unavailability_id = ?
    `;

    const updateParams = [
      user_id,
      date,
      boat_id,
      fromTime,
      toTime,
      type,
      unavailability_id
    ];

    connection.query(updateSql, updateParams, async (error, result) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          error: error.message,
          key: '2'
        });
      }

      if (result.affectedRows > 0) {
        return response.status(200).json({
          success: true,
          msg: "Unavailability Updated Successfully"
        });
      } else {
        return response.status(200).json({
          success: false,
          msg: "No record updated. Please check the unavailability_id."
        });
      }
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
      key: '2'
    });
  }
};


const sentNotification = async (request, response) => {
  const { subject, message_user, userType, select_arr } = request.body;
  try {
    if (!subject) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "subject" })
    }
    if (!message_user) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "message_user" })
    }
    if (!userType) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "userType" })
    }
    let image = request.file ? request.file.filename : null;
    if (userType == 'user') {
      if (!select_arr) {
        return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "select_arr" })
      }
    }
    if (userType === "user") {
      if (select_arr.length > 0) {
        // return response.status(200).json({success: true,msg: "Broadcast Message Sent Successfully",notiSendStatus : select_arr});
        for (var user_id of select_arr) {
          const user_id_notification = 1;
          const other_user_id_notification = user_id;
          const action = "Broadcast";
          const action_id = user_id;
          const title = subject;
          const title_2 = subject;
          const title_3 = subject;
          const title_4 = subject;
          const title_5 = subject;
          const messages = message_user;
          const message_2 = message_user;
          const message_3 = message_user;
          const message_4 = message_user;
          const message_5 = message_user;
          const action_data = { user_id: user_id_notification, other_user_id: other_user_id_notification, action_id: action_id, action: action, image: image };
          getNotificationArrSingle(image, user_id_notification, other_user_id_notification, action, action_id, title, title_2, title_3, title_4, title_5, messages, message_2, message_3, message_4, message_5, action_data, async (notification_arr_check) => {
            let notification_arr_check_new = [notification_arr_check];
            if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
              const notiSendStatus = await oneSignalNotificationSendCall(notification_arr_check_new);
              return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully", notiSendStatus: notiSendStatus, notification_arr_check_new: notification_arr_check_new });
            }
          });
          // send notification end
        }
      } else {
        return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully", key: select_arr, key: "user" });
      }
    }
    if (userType === 'all') {
      var sqlSeletUser = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND profile_complete = 1 AND user_type = 1 AND otp_verify = 1 order by user_id desc";
      connection.query(sqlSeletUser, async (error, resultUser) => {
        if (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
        }
        if (resultUser.length > 0) {

          for (var data of resultUser) {
            const user_id_notification = 1;
            const other_user_id_notification = data.user_id;
            const action = "Broadcast";
            const action_id = data.user_id;
            const title = subject;
            const title_2 = subject;
            const title_3 = subject;
            const title_4 = subject;
            const title_5 = subject;
            const messages = message_user;
            const message_2 = message_user;
            const message_3 = message_user;
            const message_4 = message_user;
            const message_5 = message_user;
            const action_data = { user_id: user_id_notification, other_user_id: other_user_id_notification, action_id: action_id, action: action, image: image };
            getNotificationArrSingle(image, user_id_notification, other_user_id_notification, action, action_id, title, title_2, title_3, title_4, title_5, messages, message_2, message_3, message_4, message_5, action_data, async (notification_arr_check) => {
              let notification_arr_check_new = [notification_arr_check];
              if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
                const notiSendStatus = await oneSignalNotificationSendCall(notification_arr_check_new);
                // return response.status(200).json({success: true,msg: "Broadcast Message Sent Successfully",notification_arr_check_new : notification_arr_check_new,notiSendStatus : notiSendStatus});
              }
            });
            // send notification end
          }
          return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully" });

        } else {
          return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully", key: "all" });
        }
      })
    }
    if (userType === 'allOwner') {
      var sqlSeletUser = "SELECT user_id FROM user_master WHERE delete_flag = 0 AND user_type = 3 order by user_id desc";
      connection.query(sqlSeletUser, async (error, resultUser) => {
        if (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
        }
        if (resultUser.length > 0) {

          for (var data of resultUser) {
            const user_id_notification = 1;
            const other_user_id_notification = data.user_id;
            const action = "Broadcast";
            const action_id = data.user_id;
            const title = subject;
            const title_2 = subject;
            const title_3 = subject;
            const title_4 = subject;
            const title_5 = subject;
            const messages = message_user;
            const message_2 = message_user;
            const message_3 = message_user;
            const message_4 = message_user;
            const message_5 = message_user;
            const action_data = { user_id: user_id_notification, other_user_id: other_user_id_notification, action_id: action_id, action: action, image: image };
            getNotificationArrSingle(image, user_id_notification, other_user_id_notification, action, action_id, title, title_2, title_3, title_4, title_5, messages, message_2, message_3, message_4, message_5, action_data, async (notification_arr_check) => {
              let notification_arr_check_new = [notification_arr_check];
              if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
                const notiSendStatus = await oneSignalNotificationSendCall(notification_arr_check_new);
                // return response.status(200).json({success: true,msg: "Broadcast Message Sent Successfully",notification_arr_check_new : notification_arr_check_new,notiSendStatus : notiSendStatus});
              }
            });
            // send notification end
          }
          return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully" });

        } else {
          return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully", key: "all" });
        }
      })
    }
    if (userType === 'owner') {
      if (select_arr.length > 0) {
        for (var user_id of select_arr) {
          const user_id_notification = 1;
          const other_user_id_notification = user_id;
          const action = "Broadcast";
          const action_id = user_id;
          const title = subject;
          const title_2 = subject;
          const title_3 = subject;
          const title_4 = subject;
          const title_5 = subject;
          const messages = message_user;
          const message_2 = message_user;
          const message_3 = message_user;
          const message_4 = message_user;
          const message_5 = message_user;
          const action_data = { user_id: user_id_notification, other_user_id: other_user_id_notification, action_id: action_id, action: action };
          // getNotificationArrSingle(user_id_notification,other_user_id_notification,action,action_id,title,title_2,title_3,title_4,title_5,messages,message_2,message_3,message_4,message_5,action_data,async (notification_arr_check) => {
          // let notification_arr_check_new = [notification_arr_check];
          //   if ( notification_arr_check_new && notification_arr_check_new.length !== 0) {
          //   const notiSendStatus = await oneSignalNotificationSendCall(notification_arr_check_new);
          //   return response.status(200).json({success: true,msg: "Broadcast Message Sent Successfully",notiSendStatus : notiSendStatus,notification_arr_check_new : notification_arr_check_new});

          //   }
          // });
          getNotificationArrSingle(image, user_id_notification, other_user_id_notification, action, action_id, title, title_2, title_3, title_4, title_5, messages, message_2, message_3, message_4, message_5, action_data, async (notification_arr_check) => {
            let notification_arr_check_new = [notification_arr_check];
            if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
              const notiSendStatus = await oneSignalNotificationSendCall(notification_arr_check_new);
            }
          });
          return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully", notiSendStatus: notiSendStatus, notification_arr_check_new: notification_arr_check_new });

          // send notification end
        }
      } else {
        return response.status(200).json({ success: true, msg: "Broadcast Message Sent Successfully", key: select_arr, key: "user" });
      }
    }


  } catch (error) {
    const record = { success: false, msg: languageMessages.internalServerError, key: error };
    return response.json(record);
  }
}

const viewUnavailability = async (request, response) => {
  const { unavailability_id } = request.query;
  try {
    if (!unavailability_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'unavailability_id' })
    }
    var sqlSelect = "SELECT unavailability_id, user_id, date, boat_id, type, from_time, to_time FROM unavailability_master WHERE unavailability_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [unavailability_id], async (error, result) => {
      if (error) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' });
      }
      if (result.length > 0) {
        var data = result[0];
        return response.status(200).json({
          success: false, msg: languageMessages.msgDataFound, unavailability: unavailability = {
            unavailability_id: data.unavailability_id,
            user_id: data.user_id,
            boat_id: data.boat_id,
            from_time: data.from_time,
            to_time: data.to_time,
            date: moment(data.date).format("DD-MMM-YYYY"),
          }
        })
      } else {
        return response.status(200).json({ success: false, msg: languageMessages.msgDataFound, unavailability: {} })
      }
    })
  } catch (error) {

  }
}


const deleteUnavailability = async (request, response) => {
  const { unavailability_id } = request.body;

  try {
    if (!unavailability_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessages.msg_empty_param,
        key: 'unavailability_id'
      });
    }

    const deleteSql = `DELETE FROM unavailability_master WHERE unavailability_id = ?`;

    connection.query(deleteSql, [unavailability_id], (error, result) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          error: error.message,
          key: '2'
        });
      }

      if (result.affectedRows > 0) {
        return response.status(200).json({
          success: true,
          msg: "Unavailability deleted successfully"
        });
      } else {
        return response.status(200).json({
          success: false,
          msg: "Unavailability not found or already deleted"
        });
      }
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
      key: '2'
    });
  }
};

//get all broadcast message 
const getAllBroadcastMessage = async (request, response) => {
  const { from_date, to_date } = request.body;

  try {

    if (!from_date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'from_date' })
    }
    if (!to_date) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'to_date' })
    }

    const sql = "SELECT unm.notification_message_id, unm.user_id, unm.notification_type, unm.other_user_id, unm.action, unm.title, unm.message_2, unm.message, unm.image, unm.createtime, um.name AS user_name, oum.name AS other_user_name FROM user_notification_message unm JOIN user_master um ON unm.user_id = um.user_id JOIN user_master oum ON unm.other_user_id = oum.user_id WHERE unm.delete_flag = 0 AND unm.createtime BETWEEN ? AND ? ORDER BY unm.createtime DESC"
    connection.query(sql, [from_date, to_date], async (error, result) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          error: error.message
        });
      }
      if (result.length <= 0) {
        return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, msgArray: [] })
      }

      let msgArray = result.map(data => ({
        notification_message_id: data.notification_message_id,
        user_id: data.user_id,
        notification_type: data.notification_type,
        other_user_id: data.other_user_id,
        action: data.action,
        title: data.title,
        message_2: data.message_2,
        message: data.message,
        image: data.image,
        createtime: moment(data.createtime).format("DD-MMM-YYYY"),
        user_name: data.user_name,
        other_user_name: data.other_user_name
      }))

      return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, msgArray: msgArray })
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//get all addons 
const getAllAddOns = async (request, response) => {

  try {

    const sql = "SELECT addon_id, addon_name, addon_name_arabic,image, createtime FROM addon_master WHERE delete_flag = 0 ORDER BY createtime DESC"
    connection.query(sql, async (error, result) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          error: error.message
        });
      }
      if (result.length <= 0) {
        return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, addonArray: [] })
      }

      let addonArray = result.map(data => ({
        addon_id: data.addon_id,
        addon_name: data.addon_name,
        addon_name_arabic: data.addon_name_arabic,
        image: data.image,
        createtime: moment(data.createtime).format("DD-MMM-YYYY"),

      }))

      return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, addonArray: addonArray })
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//add addons 
// const addAddOns = async (request, response) => {
//   const { addon_name, addon_name_arabic } = request.body;
//   try {
//     if (!addon_name) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name' })
//     }
//     if (!addon_name_arabic) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name_arabic' })
//     }

//     //check if addon name already exists 
//     const checkAddonSql = "SELECT addon_id FROM addon_master WHERE addon_name = ? AND delete_flag = 0";
//     connection.query(checkAddonSql, [addon_name], (checkError, checkResult) => {
//       if (checkError) {
//         return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
//       }
//       if (checkResult.length > 0) {
//         return response.status(200).json({ success: false, msg: "Addon name already exists", key: 'Exists' });
//       }


//       const sql = "INSERT INTO addon_master (addon_name, addon_name_arabic, createtime, updatetime) VALUES (?, ?, NOW(), NOW())"
//       connection.query(sql, [addon_name, addon_name_arabic], async (error, result) => {
//         if (error) {
//           return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
//         }
//         if (result.affectedRows > 0) {
//           return response.status(200).json({ success: true, msg: "Addons Added Successfully" })
//         }
//         else {
//           return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
//         }
//       })
//     })

//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessages.internalServerError,
//       error: error.message,
//     });
//   }
// }

// //edit addons
// const editAddons = async (request, response) => {
//   const { addon_id, addon_name, addon_name_arabic } = request.body;
//   try {
//     if (!addon_id) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_id' })
//     }
//     if (!addon_name) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name' })
//     }
//     if (!addon_name_arabic) {
//       return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name_arabic' })
//     }

//     //check if addon name already exists
//     const checkAddonSql = "SELECT addon_id FROM addon_master WHERE addon_name = ? AND delete_flag = 0 AND addon_id != ?";
//     connection.query(checkAddonSql, [addon_name, addon_id], (checkError, checkResult) => {
//       if (checkError) {
//         return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
//       }
//       if (checkResult.length > 0) {
//         return response.status(200).json({ success: false, msg: "Addon name already exists", key: 'Exists' });
//       }

//       const sql = "UPDATE addon_master SET addon_name = ?, addon_name_arabic = ?, updatetime = NOW() WHERE addon_id = ? AND delete_flag = 0"
//       connection.query(sql, [addon_name, addon_name_arabic, addon_id], async (error, result) => {
//         if (error) {
//           return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
//         }
//         if (result.affectedRows > 0) {
//           return response.status(200).json({ success: true, msg: "Addons Updated Successfully" })
//         } else {
//           return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
//         }
//       })


//     })

//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessages.internalServerError,
//       error: error.message,
//     });
//   }
// }

const addAddOns = async (request, response) => {
  const { addon_name, addon_name_arabic } = request.body;
  try {
    if (!addon_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name' })
    }
    if (!addon_name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name_arabic' })
    }

    const image = request.file ? request.file.filename : null;

    //check if addon name already exists 
    const checkAddonSql = "SELECT addon_id FROM addon_master WHERE addon_name = ? AND delete_flag = 0";
    connection.query(checkAddonSql, [addon_name], (checkError, checkResult) => {
      if (checkError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
      }
      if (checkResult.length > 0) {
        return response.status(200).json({ success: false, msg: "Addon name already exists", key: 'Exists' });
      }


      const sql = "INSERT INTO addon_master (addon_name, addon_name_arabic, image, createtime, updatetime) VALUES (?, ?,?, NOW(), NOW())"
      connection.query(sql, [addon_name, addon_name_arabic, image], async (error, result) => {
        if (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
        }
        if (result.affectedRows > 0) {
          return response.status(200).json({ success: true, msg: "Addons Added Successfully" })
        }
        else {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
        }
      })
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

const editAddons = async (request, response) => {
  const { addon_id, addon_name, addon_name_arabic } = request.body;
  try {
    if (!addon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_id' })
    }
    if (!addon_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name' })
    }
    if (!addon_name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_name_arabic' })
    }

    const image = request.file ? request.file.filename : null;

    //check if addon name already exists
    const checkAddonSql = "SELECT addon_id FROM addon_master WHERE addon_name = ? AND delete_flag = 0 AND addon_id != ?";
    connection.query(checkAddonSql, [addon_name, addon_id], (checkError, checkResult) => {
      if (checkError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
      }
      if (checkResult.length > 0) {
        return response.status(200).json({ success: false, msg: "Addon name already exists", key: 'Exists' });
      }

      // If image is provided, update it along with other fields
      if (image) {
        const sql = "UPDATE addon_master SET addon_name = ?, addon_name_arabic = ?, image = ?, updatetime = NOW() WHERE addon_id = ? AND delete_flag = 0"
        connection.query(sql, [addon_name, addon_name_arabic, image, addon_id], async (error, result) => {
          if (error) {
            return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
          }
          if (result.affectedRows > 0) {
            return response.status(200).json({ success: true, msg: "Addons Updated Successfully" })
          } else {
            return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
          }
        })
      } else {
        // If no image is provided, update only the other fields
        const sql = "UPDATE addon_master SET addon_name = ?, addon_name_arabic = ?, updatetime = NOW() WHERE addon_id = ? AND delete_flag = 0"
        connection.query(sql, [addon_name, addon_name_arabic, addon_id], async (error, result) => {
          if (error) {
            return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
          }
          if (result.affectedRows > 0) {
            return response.status(200).json({ success: true, msg: "Addons Updated Successfully" })
          } else {
            return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
          }
        })
      }
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}


//delete addons
const deleteAddOns = async (request, response) => {
  const { addon_id } = request.body
  try {
    if (!addon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_id' })
    }
    const sql = "UPDATE addon_master SET delete_flag = 1, updatetime = NOW() WHERE addon_id = ? AND delete_flag = 0"
    connection.query(sql, [addon_id], async (error, result) => {
      if (error) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
      }
      if (result.affectedRows > 0) {
        return response.status(200).json({ success: true, msg: "Addons Deleted Successfully" })
      } else {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
      }
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//get all addons sub category 
const getAllAddOnsSubCategory = async (request, response) => {
  try {
    const sql = "SELECT ascm.addon_subcategory_id, ascm.addon_id, ascm.sub_category_name, ascm.sub_category_name_arabic, ascm.createtime, am.addon_name FROM addon_subcategory_master ascm JOIN addon_master am ON ascm.addon_id = am.addon_id WHERE ascm.delete_flag = 0 ORDER BY ascm.createtime DESC"

    connection.query(sql, async (error, result) => {
      if (error) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
      }
      if (result.length <= 0) {
        return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, addonSubCategoryArray: [] })
      }

      let addonSubCategoryArray = result.map(data => ({
        addon_subcategory_id: data.addon_subcategory_id,
        addon_id: data.addon_id,
        sub_category_name: data.sub_category_name,
        sub_category_name_arabic: data.sub_category_name_arabic,
        addon_name: data.addon_name,
        createtime: moment(data.createtime).format("DD-MMM-YYYY")
      }))

      return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, addonSubCategoryArray: addonSubCategoryArray })
    })


  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//add addons sub category 
const addAddOnsSubCategory = async (request, response) => {
  const { addon_id, sub_category_name, sub_category_name_arabic } = request.body;
  try {
    if (!addon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_id' })
    }
    if (!sub_category_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'sub_category_name' })
    }
    if (!sub_category_name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'sub_category_name_arabic' })
    }

    //check if addon name already exists 
    const checkAddonSql = "SELECT addon_subcategory_id FROM addon_subcategory_master WHERE sub_category_name = ? AND addon_id = ? AND delete_flag = 0";
    connection.query(checkAddonSql, [sub_category_name, addon_id], (checkError, checkResult) => {
      if (checkError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
      }
      if (checkResult.length > 0) {
        return response.status(200).json({ success: false, msg: "Addon name already exists", key: 'Exists' });
      }

      const sql = "INSERT INTO addon_subcategory_master (addon_id, sub_category_name, sub_category_name_arabic, createtime, updatetime) VALUES (?, ?, ?, NOW(), NOW())"
      connection.query(sql, [addon_id, sub_category_name, sub_category_name_arabic], async (error, result) => {
        if (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
        }
        if (result.affectedRow > 0) {
          return response.status(200).json({ success: true, msg: "Addons Sub Category Added Successfully" })
        }
        else {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
        }
      })

    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//edit addons sub category 
const editAddonsSubCategory = async (request, response) => {
  const { addon_subcategory_id, addon_id, sub_category_name, sub_category_name_arabic } = request.body;
  try {
    if (!addon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_id' })
    }
    if (!addon_subcategory_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_subcategory_id' })
    }
    if (!sub_category_name) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'sub_category_name' })
    }
    if (!sub_category_name_arabic) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'sub_category_name_arabic' })
    }

    //check if addon name already exists 
    const checkAddonSql = "SELECT addon_subcategory_id FROM addon_subcategory_master WHERE sub_category_name = ? AND addon_id = ? AND delete_flag = 0 AND addon_subcategory_id != ?";
    connection.query(checkAddonSql, [sub_category_name, addon_id, addon_subcategory_id], (checkError, checkResult) => {
      if (checkError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
      }
      if (checkResult.length > 0) {
        return response.status(200).json({ success: false, msg: "Addon name already exists", key: 'Exists' });
      }

      const sql = "UPDATE addon_subcategory_master SET addon_id = ?, sub_category_name = ?, sub_category_name_arabic = ?, updatetime = NOW() WHERE addon_subcategory_id = ? AND delete_flag = 0"
      connection.query(sql, [addon_id, sub_category_name, sub_category_name_arabic, addon_subcategory_id], async (error, result) => {
        if (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message })
        }
        if (result.affectedRows > 0) {
          return response.status(200).json({ success: true, msg: "Addons Sub Category Updated Successfully" })
        }
        else {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
        }
      })
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//delete addons sub category 
const deleteAddOnsSubcategory = async (request, response) => {
  const { addon_subcategory_id } = request.body
  try {
    if (!addon_subcategory_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_subcategory_id' })
    }
    const sql = "UPDATE addon_subcategory_master SET delete_flag = 1, updatetime = NOW() WHERE addon_subcategory_id = ? AND delete_flag = 0"
    connection.query(sql, [addon_subcategory_id], async (error, result) => {
      if (error) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
      }
      if (result.affectedRows > 0) {
        return response.status(200).json({ success: true, msg: "Addons Deleted Successfully" })
      } else {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError })
      }
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}

//fetch add on sub category by id
const fetchAddOnSubCategoryById = async (request, response) => {
  const { addon_id } = request.query
  try {
    if (!addon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'addon_id' })
    }

    //check addon exists 
    const checkSql = "SELECT addon_id FROM addon_master WHERE addon_id = ? AND delete_flag = 0"
    connection.query(checkSql, [addon_id], (checkError, checkResult) => {
      if (checkError) {
        return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: checkError.message });
      }
      if (checkResult.length <= 0) {
        return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, key: 'addon' });
      }

      const sql = "SELECT ascm.addon_subcategory_id, am.addon_name, ascm.addon_id, ascm.sub_category_name, ascm.sub_category_name_arabic FROM addon_subcategory_master ascm JOIN addon_master am ON ascm.addon_id = am.addon_id WHERE ascm.addon_id = ? AND ascm.delete_flag = 0"
      connection.query(sql, [addon_id], async (error, result) => {
        if (error) {
          return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message });
        }
        if (result.length <= 0) {
          return response.status(200).json({ success: true, msg: languageMessages.msgDataNotFound, result: {} })
        }

        return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, result: result[0] })
      })
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
}


const fetchViewTripAddons = async (request, response) => {
  const { trip_id, addon_id } = request.query;
  try {
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: "trip_id"
      });
    }

    let fetchSql = `SELECT tam.trip_addon_id, tam.trip_id, tam.addon_id, 
                   tam.addon_subcategory_id, tam.price, tam.createtime, 
                   am.addon_name, asm.sub_category_name 
                   FROM trip_addon_master tam 
                   JOIN addon_master am ON tam.addon_id = am.addon_id 
                   JOIN addon_subcategory_master asm ON tam.addon_subcategory_id = asm.addon_subcategory_id 
                   WHERE tam.trip_id = ? AND tam.delete_flag = 0`;

    let queryParams = [trip_id];

    if (addon_id) {
      fetchSql += " AND tam.addon_id = ?";
      queryParams.push(addon_id);
    }

    connection.query(fetchSql, queryParams, (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return response.status(200).json({
          success: false,
          message: languageMessages.internalServerError,
          error: err.message
        });
      }

      const data = result.map(item => ({
        sub_category_name: item.sub_category_name,
        addon_name: item.addon_name,
        addon_id: item.addon_id,
        trip_addon_id: item.trip_addon_id,
        trip_id: item.trip_id,
        price: item.price,
        createtime: moment(item.createtime).format('DD-MM-YYYY HH:MM A')
      }));

      return response.status(200).json({
        success: true,
        message: result.length ? languageMessages.msgDataFound : languageMessages.msgDataNotFound,
        data: data
      });
    });
  } catch (error) {
    console.error("Error:", error);
    response.status(200).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
}



module.exports = {
  getContactUsDetails, sendReply, getContactUsReply, getUserAnalyticalReports, getOwnerAnalyticalReports, getTripAnalyticalReports, getUserTabularList, getTripTabularList, dashboardCount, FetchAllUsers, ActivateDeactivateUser, viewUserById, fetchUserTripDetails, fetchAllDeletedUsers, FetchAllOwners, addOwner, deleteOwner, activateDeactivateOwner, fetchOwnerById, editOwner, fetchOwnerData, fetchDeletedOwners, fetchAllStaff, fetchDeletedStaff, viewStaffById, fetchStaffData, fetchAllRole, addRole, deleteRole, fetchRoleById, editRole, fetchBanner, addBanner, editBanner, deleteBanner, fetchCountry, addCountry, editCountry, deleteCountry, fetchCityList, addCity, editCity, deleteCity, fetchTripType, addTripType, editTripType, fetchTripTypeById, deleteTripType, addCouponCode, fetchAllTrips, fetchTripById, fetchTripItemsById, getDestinationdetails, deleteDestination, addDestination, editDestination, getDestinationdetailsById, fetchFoodCategory, deleteFoodCategory, addFoodCategory, editFoodCategory, fetchFoodCategoryById, getFoodSubCategorydetails, addFoodSubCategory, deleteFoodSubCategory, fetchfoodSubCategoryById, editFoodSubCategory, getEquipmentdetails, addEquipment, deleteEquipment, editEquipment, fetchEquipmentById, fetchActivityDetails, deleteActivity, fetchActivityById, addActivity, editActivity, fetchCommission, updateCommission, getOwnerTabularList, fetchEarning, staffTabularList, getStaffAnalyticalReports, fetchBooking, fetchUserRatings, getEarningTabularList, getEarningAnalyticalReports, editCouponCode, UpdateCouponStatus, addStaffByAdminSide, editStaffByAdminSide, deleteStaffByAdminSide, deleteBoat, fetchSubAdmin, fetchSubAdminById, deleteSubAdmin, addSubAdmin, editSubAdmin, deleteTripImage, addUnavailability, editUnavailability, deleteUnavailability, viewUnavailability,
  addBoatsByAdmin, viewStaffByIdAdmin, fetchViewTripAddons, editBoat, getBoatDetail, fetchBoatData, addTrip, viewTripDetails, deleteTrip, editTrip, fetchCityListTrip, sentNotification, getAllBroadcastMessage, getAllAddOns, addAddOns, editAddons, deleteAddOns, getAllAddOnsSubCategory, addAddOnsSubCategory, editAddonsSubCategory, deleteAddOnsSubcategory, fetchAddOnSubCategoryById
}