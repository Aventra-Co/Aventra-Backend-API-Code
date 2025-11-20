const connection = require("../connection/db");

const moment = require("moment");

const jwt = require("jsonwebtoken");

const dotenv = require("dotenv");

const languageMessages = require("./languageMessages")

const { hashPassword } = require("./function");

const { mailer } = require("./mailer");

dotenv.config();

const SECRET_KEY = '123456';



//admin login

const adminLogin = async (request, response) => {

  const { email, password } = request.body;



  try {

    if (!email) {

      return response.status(200).json({

        success: false,



        message: languageMessages.msg_empty_param,



        key: "email",

      });

    }



    if (!password) {

      return response.status(200).json({

        success: false,



        message: languageMessages.msg_empty_param,



        key: "password",

      });

    }



    const hashedPassword = await hashPassword(password);


    const checkAdmin =

      "SELECT user_id, email, name, password, mobile, user_type FROM user_master WHERE email = ? AND user_type = 0 AND delete_flag = 0";



    connection.query(checkAdmin, [email], async (err, info) => {

      if (err) {

        return response.status(200).json({

          success: false,



          message: languageMessages.internalServerError,



          error: err.message,

        });

      }



      if (info.length === 0) {

        return response.status(200).json({

          success: false,



          message: languageMessages.invalidEmail,



          key: "email",

        });

      }



      //login starts

      const password = info[0].password;




      if (password !== hashedPassword) {

        return response.status(200).json({

          success: false,



          message: languageMessages.invalidPassword,



          key: "password",

        });

      }



      if (password === hashedPassword) {

        let payload = { subjec: email }
        const token = jwt.sign(payload, SECRET_KEY);


        return response.status(200).json({

          success: true,



          message: languageMessages.loginSuccessfully,



          token: token,

          UserData: info,

        });

      } else {

        return response.status(200).json({

          success: false,






          message: languageMessages.invalidCredentials,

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



// forgot passwords reset link 


const forgotPasswordResetLink = async (request, response) => {

  const { email } = request.body;



  try {

    if (!email) {

      return response.status(200).json({

        success: false,



        message: languageMessages.msg_empty_param,



        key: "email",

      });

    }



    //check admin exist or not

    const sql =

      "SELECT user_id, email, f_name, l_name, name FROM user_master WHERE email = ? AND delete_flag=0 AND user_type = 0";



    connection.query(sql, [email], async (err, info) => {

      if (err) {

        return response.status(200).json({

          success: false,



          message: languageMessages.internalServerError,



          error: err.message,

        });

      }



      if (info.length <= 0) {

        return response.status(200).json({

          success: false,



          message: languageMessages.invalidEmail,



          key: "email",

        });

      }



      const admin_name = info[0].name







      const postData = {

        adminEmail: email,

        adminName: admin_name,

        app_name: "Aventra App",

        app_logo: "https://myboatonline.com/app/server/logo/logo.png"

      }





      await mailer(postData).then(async (data) => {

        if (data.status === "yes") {

          return response.status(200).json({

            success: true,



            message: languageMessages.resetLinkSendSuccessfully,



            info: info,

          });

        }

      });

    });

  } catch (err) {

    return response.status(200).json({

      success: false,



      message: languageMessages.internalServerError,

    });

  }

};



// forgot password change password

const changeAdminPassword = async (request, response) => {

  const { password } = request.body;



  try {

    if (!password) {

      return response.status(200).json({

        success: false,



        message: languageMessages.msg_empty_param,



        key: "password",

      });

    }



    const hashedPassword = await hashPassword(password);



    const updatePassword = await new Promise((resolve, reject) => {

      let updatePassword = "UPDATE user_master SET password = ? WHERE user_type = 0 AND delete_flag = 0";

      connection.query(updatePassword, [hashedPassword], async (error, result) => {

        if (error) {

          reject(error);

        }

        else {

          resolve(result)

        }

      })

    });



    if (updatePassword.affectedRows == 0) {

      return response.status(200).json({ success: false, msg: languageMessages.passwordResetError })

    }

    return response.status(200).json({ success: true, msg: languageMessages.passwordReset })



  } catch (err) {

    return response.status(200).json({

      success: false,



      message: languageMessages.internalServerError,

    });

  }

};



// Fetch About Content

const fetchcontent = async (request, response) => {

  const { content_type } = request.query;

  if (!content_type) {

    return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: "1", });

  }

  try {

    var fetch = 'SELECT content, content_2, content_3, content_4, content_5 FROM content_master WHERE content_type = ? AND delete_flag = 0';

    connection.query(fetch, [content_type], async (err, res) => {

      if (err) {

        return response.status(20).json({ success: false, smg: languageMessages.internalServerError });

      }

      if (res.length <= 0) {

        return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, res: 'NA' });

      }

      let data = res[0];

      let content_data_arr = [];

      if (res.length > 0) {

        content_data_arr.push({

          content_type: data.content_type,
          content_english: data.content,
          content_arabic: data.content_2,
          content_french: data.content_3,
          content_italian: data.content_4,
          content_korean: data.content_5,


        });
        return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, res: content_data_arr });
      }
    })
  } catch (error) {

    return response.status(200).json({ success: false, msg: languageMessages.internalServerError });

  }

}; //sdfsssssssssssssssssssssssssssssssssssssssssss


// Upadate About Content
//Abhi................ OLD 
// const updateContent = async (request, response) => {

//   const { content, content_arabic, content_french, content_italian, content_korean, content_type } = request.body;

//   // Validate content_type
//   if (content_type === undefined || content_type === null) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessages.msg_empty_param,
//       key: 'content_type',
//     });
//   }

//   // Validate content_English
//   if (!content) {
//     return response.status(400).json({
//       success: false,
//       msg: languageMessages.msg_empty_param,
//       key: 'content_english',
//     });
//   }

//   // Validate content_arabic
//   if (!content_arabic) {
//     return response.status(400).json({
//       success: false,
//       msg: languageMessages.msg_empty_param,
//       key: 'content_arabic',
//     });
//   }

//   // Validate content_french
//   if (!content_french) {
//     return response.status(400).json({
//       success: false,
//       msg: languageMessages.msg_empty_param,
//       key: 'content_french',
//     });
//   }

//   // Validate content_italian
//   if (!content_italian) {
//     return response.status(400).json({
//       success: false,
//       msg: languageMessages.msg_empty_param,
//       key: 'content_italian',
//     });
//   }

//   // Validate content_french
//   if (!content_korean) {
//     return response.status(400).json({
//       success: false,
//       msg: languageMessages.msg_empty_param,
//       key: 'content_korean',
//     });
//   }

//   try {
//     // Check if content_type exists
//     const checkQuery = 'SELECT content_type FROM content_master WHERE content_type = ? AND delete_flag = 0';

//     const [existingContent] = await new Promise((resolve, reject) =>
//       connection.query(checkQuery, [content_type], (err, res) => (err ? reject(err) : resolve(res)))
//     );

//     if (!existingContent) {
//       return response.status(404).json({
//         success: false,
//         msg: languageMessages.msgDataNotFound,
//       });
//     }

//     // Update content
//     const updateQuery = 'UPDATE content_master SET content = ?, content_2 = ?, content_3 = ?, content_4 = ?, content_5 = ?  WHERE content_type = ?';
//     const updateResult = await new Promise((resolve, reject) =>
//       connection.query(updateQuery, [content, content_arabic, content_french, content_italian, content_korean, content_type], (err, res) => (err ? reject(err) : resolve(res)))
//     );

//     if (updateResult.affectedRows > 0) {
//       return response.status(200).json({
//         success: true,
//         msg: languageMessages.ContentUpdated,
//       });
//     } else {
//       return response.status(500).json({
//         success: false,
//         msg: languageMessages.ContentNotUpdate,
//       });
//     }
//   } catch (error) {
//     console.error('Error:', error);
//     return response.status(500).json({
//       success: false,
//       msg: languageMessages.internalServerError,
//       err: error.message,
//     });
//   }
// };


//get admin profile 
//Only for check

const updateContent = async (request, response) => {
  const { content, content_arabic, content_french, content_italian, content_korean, content_type } = request.body;

  // Validate content_type
  if (content_type === undefined || content_type === null) {
    return response.status(400).json({
      success: false,
      msg: languageMessages.msg_empty_param,
      key: 'content_type',
    });
  }

  // List of content types that only need English content (simple fields)
  const simpleContentTypes = [
    3, // android app url
    4, // ios app url
    5  // share message
  ];

  try {
    // Check if content_type exists
    const checkQuery = 'SELECT content_type FROM content_master WHERE content_type = ? AND delete_flag = 0';
    const [existingContent] = await new Promise((resolve, reject) =>
      connection.query(checkQuery, [content_type], (err, res) => (err ? reject(err) : resolve(res)))
    )

    if (!existingContent) {
      return response.status(404).json({
        success: false,
        msg: languageMessages.msgDataNotFound,
      });
    }

    // Validate content based on content type
    if (simpleContentTypes.includes(Number(content_type))) {
      // Simple content types only need English content
      if (!content) {
        return response.status(400).json({
          success: false,
          msg: languageMessages.msg_empty_param,
          key: 'content',
        });
      }

      // Update only English content for simple fields
      const updateQuery = 'UPDATE content_master SET content = ? WHERE content_type = ?';
      const updateResult = await new Promise((resolve, reject) =>
        connection.query(updateQuery, [content, content_type], (err, res) => (err ? reject(err) : resolve(res)))
      );

      if (updateResult.affectedRows > 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessages.ContentUpdated,
        });
      }
    } else {
      // Complex content types need all language fields
      if (!content || !content_arabic || !content_french || !content_italian || !content_korean) {
        return response.status(400).json({
          success: false,
          msg: languageMessages.msg_empty_param,
          key: !content ? 'content' :
            !content_arabic ? 'content_arabic' :
              !content_french ? 'content_french' :
                !content_italian ? 'content_italian' : 'content_korean',
        });
      }

      // Update all content fields for complex types
      const updateQuery = 'UPDATE content_master SET content = ?, content_2 = ?, content_3 = ?, content_4 = ?, content_5 = ? WHERE content_type = ?';
      const updateResult = await new Promise((resolve, reject) =>
        connection.query(updateQuery, [content, content_arabic, content_french, content_italian, content_korean, content_type], (err, res) => (err ? reject(err) : resolve(res)))
      );

      if (updateResult.affectedRows > 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessages.ContentUpdated,
        });
      }
    }

    // If no rows were affected
    return response.status(500).json({
      success: false,
      msg: languageMessages.ContentNotUpdate,
    });
  } catch (error) {
    console.error('Error:', error);
    return response.status(500).json({
      success: false,
      msg: languageMessages.internalServerError,
      err: error.message,
    });
  }
};



const getAdminProfile = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'user_id'
      })
    }

    //check user exist 
    const sql = "SELECT user_id, name, image, email, mobile FROM user_master WHERE user_id = ? AND delete_flag = 0"
    connection.query(sql, [user_id], (err, info) => {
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
          message: languageMessages.msgUserNotFound,
          info: {}
        })
      }

      return response.status(200).json({
        success: true,
        message: languageMessages.msgDataFound,
        info: info[0]
      })


    })

  } catch (error) {
    return response
      .status(200)
      .json({
        success: false,
        msg: languageMessages.internalServerError,
        error: error.message,
      });
  }
}

//change admin password 
const updateAdminPassword = async (request, response) => {
  const { user_id, old_password, new_password } = request.body
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'user_id'
      })
    }
    if (!old_password) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'old_password'
      })
    }
    if (!new_password) {
      return response.status(200).json({
        success: false,
        message: languageMessages.msg_empty_param,
        key: 'new_password'
      })
    }

    //fetch old password 
    const fetchSql = "SELECT user_id, password, email FROM user_master WHERE user_id = ? AND delete_flag = 0"
    connection.query(fetchSql, [user_id], async (err, info) => {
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

      const password = info[0].password
      const oldHashedPassword = await hashPassword(old_password)
      const newHashedPassword = await hashPassword(new_password)


      if (oldHashedPassword !== password) {

        return response.status(200).json({
          success: false,
          message: languageMessages.oldAndNewPasswordNotSame,

        })
      } else {
        if (password == newHashedPassword) {
          return response.status(200).json({
            success: false,
            message: "Same Password",
            key: 'samePassword'

          })
        } else {
          const updateSql = "UPDATE user_master SET password = ? WHERE user_id = ?"
          connection.query(updateSql, [newHashedPassword, user_id], (passwordError, passwordResult) => {
            if (passwordError) {
              return response.status(200).json({
                success: false,
                message: languageMessages.internalServerError,
                error: passwordError.message
              })
            }
            if (passwordResult.affectedRows > 0) {
              return response.status(200).json({
                success: true,
                message: languageMessages.passwordUpdatedSuccessfully
              })
            } else {
              return response.status(200).json({
                success: true,
                message: languageMessages.passwordNotUpdated,
                key: "old_password",
              })
            }
          })
        }
        //update password 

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

//edit profile 
const editAdminProfile = async (request, response) => {
  const { name, email, mobile, user_id } = request.body;
  try {
    let image = request.file ? request.file.filename : null;

    // return response.status(200).json({
    //   success: true,
    //   msg: image,
    //   key: image,
    // });

    if (!name || !email || !mobile || !user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessages.msg_empty_param,
        key: '1',
      });
    }

    let updateQuery = "UPDATE user_master SET name = ?, email = ?, mobile = ?";
    let params = [name, email, mobile];

    if (image) {
      updateQuery += ", image = ?";
      params.push(image);
    }

    updateQuery += " WHERE user_id = ? AND user_type IN (0) AND delete_flag = 0";
    params.push(user_id);

    connection.query(updateQuery, params, (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessages.internalServerError,
          err: err.message,
        });
      }

      if (result.affectedRows > 0) {
        return response.status(200).json({
          success: true,
          msg: "Admin profile updated successfully.",
          key: "Edit",
        });
      } else {
        return response.status(200).json({
          success: false,
          msg: "Failed to update profile. Admin not found.",
          key: 7,

        });
      }
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessages.internalServerError,
      error: error.message,
    });
  }
};



//For Owner Name 

// const fetchAllRatingReview = async (request, response) => {
//   try {
//     // Fetch all ratings with user and trip information
//     const fetchRating = await new Promise((resolve, reject) => {
//       let query = `
//         SELECT 
//           rr.rating_review_id, 
//           rr.user_id, 
//           um.name AS user_name, 
//           rr.trip_id, 
//           tm.trip_name_english, 
//           tm.user_id AS owner_id,  
//           rr.time, 
//           rr.clean, 
//           rr.captain, 
//           rr.hospitality, 
//           rr.food, 
//           rr.equipment, 
//           rr.entertainment, 
//           rr.review, 
//           rr.createtime
//         FROM rating_review_master rr
//         LEFT JOIN user_master um ON rr.user_id = um.user_id
//         LEFT JOIN trip_master tm ON rr.trip_id = tm.trip_id
//         WHERE rr.delete_flag = 0
//         ORDER BY rr.createtime DESC
//       `;

//       connection.query(query, (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });

//     if (fetchRating.length === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessages.msgDataNotFound,
//         rating_arr: []
//       });
//     }

//     // Get all unique owner IDs from the trips
//     const ownerIds = [...new Set(fetchRating.map(rating => rating.owner_id))];

//     // Fetch owner names (users with user_type = 3) in a single query
//     const ownerNames = await new Promise((resolve, reject) => {
//       let query = `
//         SELECT user_id, name 
//         FROM user_master 
//         WHERE user_id IN (?) AND user_type = 3
//       `;

//       connection.query(query, [ownerIds], (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });

//     // Create a map of owner_id to owner_name for quick lookup
//     const ownerNameMap = {};
//     ownerNames.forEach(owner => {
//       ownerNameMap[owner.user_id] = owner.name;
//     });

//     // Prepare the response array
//     let rating_arr = fetchRating.map(data => {
//       return {
//         rating_review_id: data.rating_review_id,
//         user_name: data.user_name,
//         trip_name_english: data.trip_name_english,
//         owner_name: ownerNameMap[data.owner_id] || 'Owner not found', // Added owner name
//         time: data.time,
//         clean: data.clean,
//         captain: data.captain,
//         hospitality: data.hospitality,
//         food: data.food,
//         equipment: data.equipment,
//         entertainment: data.entertainment,
//         review: data.review,
//         createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
//       };
//     });

//     return response.status(200).json({
//       success: true,
//       msg: languageMessages.msgDataFound,
//       rating_arr: rating_arr
//     });
//   }
//   catch (error) {
//     console.error("Error in fetchAllRatingReview:", error);
//     return response.status(500).json({
//       success: false,
//       msg: languageMessages.internalServerError,
//       error: error.message
//     });
//   }
// }
// fetch all fetch All Rating Review


//OLD Rating Review API

// const fetchAllRatingReview = async (request, response) => {

//   try {
//     const fetchRating = await new Promise((resolve, reject) => {

//       let query = `

//       SELECT 
//     rr.rating_review_id, 
//     rr.user_id, 
//     um.name AS user_name, 
//     rr.trip_id, 
//     tm.trip_name_english, 
//     rr.time, 
//     rr.clean, 
//     rr.captain, 
//     rr.hospitality, 
//     rr.food, 
//     rr.equipment, 
//     rr.entertainment, 
//     rr.review, 
//     rr.createtime
// FROM rating_review_master rr
// LEFT JOIN user_master um ON rr.user_id = um.user_id
// LEFT JOIN trip_master tm ON rr.trip_id = tm.trip_id
// WHERE rr.delete_flag = 0
// ORDER BY rr.createtime DESC

//       `

//       connection.query(query, async (error, result) => {
//         if (error) {
//           reject(error)
//         }
//         else {
//           resolve(result);
//         }
//       })
//     });

//     if (fetchRating.length == 0) {
//       return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, rating_arr: [] })
//     }


//     let rating_arr = []

//     for (let data of fetchRating) {

//       rating_arr.push({
//         rating_review_id: data.rating_review_id,
//         user_name: data.user_name,
//         trip_name_english: data.trip_name_english,
//         time: data.time,
//         clean: data.clean,
//         captain: data.captain,
//         hospitality: data.hospitality,
//         food: data.food,
//         equipment: data.equipment,
//         entertainment: data.entertainment,
//         review: data.review,
//         createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A")
//       })
//     }

//     return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, role_arr: rating_arr })
//   }
//   catch (error) {
//     return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
//   }
// }

const fetchAllRatingReview = async (request, response) => {
  try {
    const fetchRating = await new Promise((resolve, reject) => {
      let query = `
      SELECT 
        rr.rating_review_id, 
        rr.user_id, 
        um.name AS user_name, 
        rr.trip_id, 
        rr.total_rating,
        tm.trip_name_english, 
        tm.boat_id,
        bm.boat_name_english,
        rr.time, 
        rr.clean, 
        rr.captain, 
        rr.hospitality, 
        rr.food, 
        rr.equipment, 
        rr.entertainment, 
        rr.review, 
        rr.createtime
      FROM rating_review_master rr
      LEFT JOIN user_master um ON rr.user_id = um.user_id
      LEFT JOIN trip_master tm ON rr.trip_id = tm.trip_id
      LEFT JOIN boat_master bm ON tm.boat_id = bm.boat_id
      WHERE rr.delete_flag = 0
      ORDER BY rr.createtime DESC
      `;

      connection.query(query, async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result);
        }
      })
    });

    if (fetchRating.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, rating_arr: [] })
    }

    let rating_arr = []

    for (let data of fetchRating) {
      rating_arr.push({
        rating_review_id: data.rating_review_id,
        user_name: data.user_name,
        trip_name_english: data.trip_name_english,
        boat_name_english: data.boat_name_english,
        total_rating: data.total_rating,
        time: data.time,
        clean: data.clean,
        captain: data.captain,
        hospitality: data.hospitality,
        food: data.food,
        equipment: data.equipment,
        entertainment: data.entertainment,
        review: data.review,
        createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A")
      })
    }

    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, rating_arr: rating_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}

// delete Rating
const deleteRating = async (request, response) => {

  const { rating_review_id } = request.body;

  try {
    if (!rating_review_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'rating_review_id' })
    }

    // let check rating exist in database or not
    let checkRating = await new Promise((resolve, reject) => {
      let check = "SELECT rating_review_id, time  FROM rating_review_master WHERE rating_review_id = ? AND delete_flag = 0";
      connection.query(check, [rating_review_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });

    if (checkRating.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }

    let Delete = await new Promise((resolve, reject) => {
      let DeleteQuery = "UPDATE rating_review_master SET delete_flag = 1 WHERE rating_review_id = ?";
      connection.query(DeleteQuery, [rating_review_id], async (error, result) => {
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
    return response.status(200).json({ success: true, msg: "Rating Deleted" })


  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}




// fetch all Coupon Code
const fetchAllCoupon = async (request, response) => {
  try {
    const fetchCoupom = await new Promise((resolve, reject) => {
      let query = "SELECT `coupon_id`, `coupon_code`, `createtime`, start_date,end_date,status FROM `coupon_master` WHERE delete_flag = 0 ORDER BY createtime DESC";
      connection.query(query, async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result);
        }
      })
    });

    if (fetchCoupom.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound, coupon_arr: [] })
    }

    const todayDate = moment().startOf('day')

    let coupon_arr = [];
    for (let data of fetchCoupom) {
      const endDate = moment(data.end_date).startOf('day')

      coupon_arr.push({
        coupon_id: data.coupon_id,
        coupon_code: data.coupon_code,
        start_date: moment(data.start_date).format("DD-MM-YYYY"),
        end_date: moment(data.end_date).format("DD-MM-YYYY"),
        status: data.status,
        status_lable: todayDate.isBefore(endDate) ? "Active" : "Expired",
        createtime: moment(data.createtime).format("DD-MM-YYYY hh:mm A")
      });
    }
    return response.status(200).json({ success: true, msg: languageMessages.msgDataFound, role_arr: coupon_arr })
  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}





// delete Coupon
const deleteCouponCode = async (request, response) => {

  const { coupon_id } = request.body;

  try {
    if (!coupon_id) {
      return response.status(200).json({ success: false, msg: languageMessages.msg_empty_param, key: 'coupon_id' })
    }

    // let check rating exist in database or not
    let checkCoupon = await new Promise((resolve, reject) => {
      let check = "SELECT coupon_id, createtime FROM coupon_master WHERE coupon_id = ? AND delete_flag = 0";
      connection.query(check, [coupon_id], async (error, result) => {
        if (error) {
          reject(error)
        }
        else {
          resolve(result)
        }
      })
    });

    if (checkCoupon.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessages.msgDataNotFound })
    }

    let Delete = await new Promise((resolve, reject) => {
      let DeleteQuery = "UPDATE coupon_master SET delete_flag = 1 WHERE coupon_id = ?";
      connection.query(DeleteQuery, [coupon_id], async (error, result) => {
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
    return response.status(200).json({ success: true, msg: "coupon_id Deleted" })


  }
  catch (error) {
    return response.status(200).json({ success: false, msg: languageMessages.internalServerError, error: error.message, key: '2' })
  }
}




module.exports = {

  adminLogin,

  forgotPasswordResetLink,

  changeAdminPassword,

  fetchcontent,

  updateContent,

  getAdminProfile,

  updateAdminPassword,

  editAdminProfile,

  fetchAllRatingReview,

  deleteRating,

  fetchAllCoupon,

  deleteCouponCode,

}



