const connection = require("../Model/connection.js");
const languageMessage = require("../Controller/languageMessage");
const {
  generateOTP,
  getTripAddon,
  getTripSlots,
} = require("../Controller/function");
const { contactUsMailer, sendEmailToAdmin } = require("./MailerApi");
const {
  oneSignalNotificationSendCall,
  getNotificationArrSingle,
  getNotificationArrSingleOwner,
  oneSignalNotificationSendCallOwner,
} = require("./notification.js");
const moment = require("moment-timezone");
require("dotenv").config();
const {
  getTripAverageAndTotalRating,
  getDestinationAvgRating,
  getTripFixedSlots,
  getFixedSlots,
  getTripRatings,
} = require("./function.js");
let createtime = moment().tz("Asia/kolkata").format("YYYY-MM-DD HH:mm:ss");
let updatetime = moment().tz("Asia/kolkata").format("YYYY-MM-DD HH:mm:ss");
const kuwaitTime = moment().tz(process.env.TIME_ZONE).format("YYYY-MM-DD");
const multer = require("multer");
// function for fetch Countri
const fetchCountry = async (request, response) => {
  try {
    let fetchCountry =
      "SELECT country_id, country_name, country_name_arabic, createtime FROM country_master WHERE delete_flag = 0";
    connection.query(fetchCountry, async (error, info) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: error.message,
        });
      }
      if (info.length == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.msgDataNotFound,
          country_arr: [],
        });
      }
      let country_arr = [];
      for (let data of info) {
        country_arr.push({
          country_id: data.country_id,
          country_name: [data.country_name, data.country_name_arabic],
          country_name_arabic: data.country_name_arabic,
          createtime: moment(data.createtime).format("DD-MM-YYYY hh:ss A"),
        });
      }
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        country_arr: country_arr,
      });
    });
  } catch (error) {
    return response.status({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
};
// fetch city by country id .
const fetchCity = async (request, response) => {
  const { country_id } = request.query;
  try {
    if (!country_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "country_id",
      });
    }
    let result = await new Promise((resolve, reject) => {
      let fetchCity =
        "SELECT city_id, city_name, city_image, city_name_arabic FROM city_master WHERE delete_flag = 0 AND country_id = 89";
      connection.query(fetchCity, async (error, info) => {
        if (error) {
          reject(error);
        } else {
          resolve(info);
        }
      });
    });
    let city_arr = [];
    if (result.length == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        city_arr: [],
      });
    }
    for (let data of result) {
      city_arr.push({
        city_id: data.city_id,
        city_image: data.city_image,
        city_name: [data.city_name, data.city_name_arabic],
      });
    }
    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      city_arr: city_arr,
    });
  } catch (error) {
    return response.status({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
}


const homePageAPI = async (request, response) => {
  const { user_id, tab_type } = request.query

  try {

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    /* ---------- USER CHECK ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag 
        FROM user_master 
        WHERE (user_id = ? OR user_id = 0) 
        AND delete_flag = 0 
        AND user_type = 1
      `;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (user_id != 0) {

      if (CheckUser.length == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.msgUserNotFound
        });
      }

      if (CheckUser[0].active_flag == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0
        });
      }

    }

    /* ---------- DELETE CHAT ---------- */

    await new Promise((resolve, reject) => {
      connection.query(
        "DELETE FROM chat_status_master WHERE user_id = ?",
        [user_id],
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
    });

    const { notificationCount } = await getNotificationCount(user_id);
    let entity_type = tab_type == "property" ? 1 : 0
    const banner_arr = await getAllBanner(entity_type)

    /* =========================================================
       SEA TAB
    ========================================================= */

    if (tab_type == "sea") {

      const activity_arr = await getAllActivityHomePage();
      const activity_arr_active = await getAllActivityHomePageActive();
      const destination_arr = await getAllDestinations();
      const destination_arr_active = await getAllActiveDestinations();

      const popular_boat_arr = await new Promise((resolve, reject) => {

  const sql = `
    SELECT 
      tm.trip_id,
      tm.trip_image,
      tm.advertisement_type,
      tm.discount,
      tm.coupon_discount,
      tm.price_per_hour,
      tm.max_people,

      tm.trip_name_english,
      tm.trip_name_arabic,
      tm.trip_name_french,
      tm.trip_name_italian,
      tm.trip_name_korean,

      bm.boat_name_english,
      bm.boat_name_arabic,
      bm.boat_name_french,
      bm.boat_name_italian,
      bm.boat_name_korean,

      dm.destination_english,
      dm.destination_arabic,
      dm.destination_french,
      dm.destination_italian,
      dm.destination_korean,

      c.city_name,
      c.city_name_arabic,

      IF(fm.favourite_id IS NULL,0,1) AS favourite_status,

      IFNULL(rr.avg_rating,0.00) as total_rating

    FROM trip_master tm

    LEFT JOIN boat_master bm 
      ON bm.boat_id = tm.boat_id

    LEFT JOIN destination_master dm 
      ON dm.destination_id = tm.destination_id

    LEFT JOIN city_master c
      ON c.city_id = tm.city_id

    LEFT JOIN favourite_master fm
      ON fm.trip_id = tm.trip_id
      AND fm.user_id = ?
      AND fm.entity_type = 0
      AND fm.delete_flag = 0

    LEFT JOIN (
      SELECT 
        trip_id,
        ROUND(AVG(total_rating),2) as avg_rating
      FROM rating_review_master
      WHERE delete_flag = 0
      AND entity_type = 0
      GROUP BY trip_id
    ) rr ON rr.trip_id = tm.trip_id

    WHERE tm.delete_flag = 0

    ORDER BY total_rating DESC
    LIMIT 5
  `;

  connection.query(sql, [user_id], (err, res) => {
    if (err) reject(err);
    else resolve(res);
  });

});


/* ---------- FORMAT EXACT STRUCTURE ---------- */

const formattedPopularBoats = popular_boat_arr.map(row => ({
  trip_id: row.trip_id,
  trip_image: row.trip_image,

  advertisement_type: row.advertisement_type, // 0=private,1=public

  discount: row.discount,
  coupon_discount: row.coupon_discount,

  city_name: [
    row.city_name,
    row.city_name_arabic
  ],

  favourite_status: row.favourite_status,
  favourite_status_label: "0 for not favourite, 1 for favourite",

  trip_name_english: [
    row.trip_name_english,
    row.trip_name_arabic,
    row.trip_name_french,
    row.trip_name_italian,
    row.trip_name_korean
  ],

  price_per_hour: row.price_per_hour,
  max_people: row.max_people,

  boat_name_english: [
    row.boat_name_english,
    row.boat_name_arabic,
    row.boat_name_french,
    row.boat_name_italian,
    row.boat_name_korean
  ],

  destination_english: [
    row.destination_english,
    row.destination_arabic,
    row.destination_french,
    row.destination_italian,
    row.destination_korean
  ],

  total_rating: row.total_rating.toFixed(2)
}));

      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        notificationCount,
        popular_boat_arr:formattedPopularBoats,
        activity_arr_active: activity_arr,
        activity_arr: activity_arr_active,
        banner_arr,
        destination_arr,
        destination_arr_active
      });

    }

    /* =========================================================
       PROPERTY TAB
    ========================================================= */

    if (tab_type == "property") {

      /* ---------- PROPERTY TYPES ---------- */

      const property_types = await new Promise((resolve, reject) => {

        const sql = `
          SELECT property_type_id,
                 property_type_name,
                 property_type_name_arabic, vector_image, property_type_image
          FROM property_type_master
          WHERE delete_flag = 0
        `;

        connection.query(sql, (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });

      });

      property_types.forEach(p => {
        p.property_type_name = [
          p.property_type_name,
          p.property_type_name_arabic
        ];
      })


      /* ---------- PROPERTY ADS (LIMIT 5) ---------- */

      const ads = await new Promise((resolve, reject) => {

    const sql = `
SELECT 
  pam.property_ad_id,
  pam.property_id,
  pam.address,
  pam.latitude,
  pam.longitude,
  pam.max_adult, pam.max_child,
  pam.coupon_code, pam.coupon_discount, pam.discount_percentage,
  pam.one_day_price, pam.one_day_active, pam.weekday_price, pam.weekday_active,
  pam.weekend_price, pam.weekend_active, pam.full_week_price, pam.full_week_active,

  prm.property_name_english,
  prm.property_name_arabic,
  prm.property_type,

  pt.property_type_name,
  pt.property_type_name_arabic,
  pt.property_type_image,
  pt.vector_image,

  co.country_name,
  c.city_name,
  co.country_name_arabic,
  c.city_name_arabic,

  pim.image_path,
  pim.is_cover,

  IF(fm.favourite_id IS NULL,0,1) AS favourite_status,
  IFNULL(rr.avg_rating,0.0) AS rating

FROM property_advertisement_master pam

LEFT JOIN property_master prm
ON prm.property_id = pam.property_id

LEFT JOIN property_type_master pt
ON pt.property_type_id = prm.property_type

LEFT JOIN country_master co 
ON co.country_id = pam.country_id

LEFT JOIN city_master c
ON c.city_id = pam.city_id

LEFT JOIN property_image_master pim
ON pam.property_ad_id = pim.property_ad_id
AND pim.is_cover = 1

LEFT JOIN favourite_master fm
ON fm.trip_id = pam.property_ad_id
AND fm.user_id = ?
AND fm.entity_type = 1
AND fm.delete_flag = 0

LEFT JOIN (
    SELECT 
        trip_id,
        ROUND(AVG(total_rating),1) AS avg_rating
    FROM rating_review_master
    WHERE delete_flag = 0
    AND entity_type = 1
    GROUP BY trip_id
) rr ON rr.trip_id = pam.property_ad_id

WHERE pam.delete_flag = 0

ORDER BY pam.property_ad_id DESC
LIMIT 5
`;

        connection.query(sql, [user_id], (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });

      });

      /* ---------- PROPERTY TYPES WITH ADS ---------- */

      // const active_property_types = property_types.filter(type =>
      //   ads.some(ad => ad.property_type == type.property_type_id)
      // );
      const active_property_types = await new Promise((resolve, reject) => {

  const sql = `
    SELECT DISTINCT 
      pt.property_type_id,
      pt.property_type_name,
      pt.vector_image,
      pt.property_type_image,
      pt.property_type_name_arabic
    FROM property_type_master pt

    INNER JOIN property_master pm 
      ON pm.property_type = pt.property_type_id

    INNER JOIN property_advertisement_master pam 
      ON pam.property_id = pm.property_id

    WHERE 
      pt.delete_flag = 0
      AND pam.delete_flag = 0
  `;

  connection.query(sql, (err, res) => {
    if (err) reject(err);
    else resolve(res);
  });

});

// format same as before
active_property_types.forEach(p => {
  p.property_type_name = [
    p.property_type_name,
    p.property_type_name_arabic
  ];
});

      const formattedAds = ads.map(row => {

  let priceOptions = [];

  if (row.one_day_active == 1 && row.one_day_price > 0) {
    priceOptions.push(row.one_day_price);
  }

  if (row.weekday_active == 1 && row.weekday_price > 0) {
    priceOptions.push(row.weekday_price);
  }

  if (row.weekend_active == 1 && row.weekend_price > 0) {
    priceOptions.push(row.weekend_price);
  }

  if (row.full_week_active == 1 && row.full_week_price > 0) {
    priceOptions.push(row.full_week_price);
  }

  let starting_price = priceOptions.length ? Math.min(...priceOptions) : 0;

  return {

    ...row,

    starting_price,

    favourite_status: row.favourite_status,
    rating: parseFloat(row.rating),

   

    property_type_name: [
      row.property_type_name,
      row.property_type_name_arabic
    ],

    country_name: [
      row.country_name,
      row.country_name_arabic
    ],

    city_name: [
      row.city_name,
      row.city_name_arabic
    ]

  };

});

const popular_city_arr = await new Promise((resolve, reject) => {

  const sql = `
    SELECT 
      c.city_id,
      c.city_name,
      c.city_name_arabic,
      c.city_image,
      IFNULL(rr.avg_rating,0) as rating

    FROM property_advertisement_master pam

    INNER JOIN city_master c 
      ON c.city_id = pam.city_id
      AND c.delete_flag = 0

    LEFT JOIN (
      SELECT 
        pam.city_id,
        ROUND(AVG(rm.total_rating),1) as avg_rating
      FROM rating_review_master rm
      INNER JOIN property_advertisement_master pam 
        ON pam.property_ad_id = rm.trip_id
      WHERE rm.delete_flag = 0
      AND rm.entity_type = 1
      GROUP BY pam.city_id
    ) rr ON rr.city_id = c.city_id

    WHERE pam.delete_flag = 0
    AND pam.status = 1

    GROUP BY c.city_id
    ORDER BY rating DESC
  `;

  connection.query(sql, (err, res) => {
    if (err) reject(err);
    else resolve(res);
  });

});

// format
popular_city_arr.forEach(c => {
  c.city_name = [c.city_name, c.city_name_arabic];
});



      return response.status(200).json({

        success: true,
        msg: languageMessage.msgDataFound,

        notificationCount,

        popular_city_arr:popular_city_arr,

        property_type_arr: property_types,

        property_type_arr_active: active_property_types,

        banner_arr,

        property_advertisement_arr: formattedAds

      });

    }

    /* ---------- DEFAULT ---------- */

    return response.status(200).json({
      success: false,
      msg: "Invalid tab_type"
    });

  } catch (error) {

    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message
    });

  }

}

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

    const count = countResult ? (countResult[0] ? countResult[0].count : 0) : 0;
    return { notificationCount: count };
  } catch (error) {
    return { notificationCount: 0 };
  }
};

async function getAllActivityHomePage() {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT trip_type_id , name_english , name_arabic, image, vector_image, createtime FROM trip_type_master WHERE delete_flag = 0 ORDER BY trip_type_id DESC";
    connection.query(sqlSelect, async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        let activity_arr = [];
        if (result.length > 0) {
          for (let data of result) {
            activity_arr.push({
              trip_type_id: data.trip_type_id,
              name_english: [data.name_english, data.name_arabic],
              image: data.image,
              vector_image: data.vector_image,
              createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
            });
          }
          resolve(activity_arr.length > 0 ? activity_arr : "NA");
        } else {
          resolve("NA");
        }
      }
    });
  });
}


async function getAllActivityHomePageActive() {
  return new Promise((resolve, reject) => {
    // Step 1: Get all distinct trip_type_ids from trip_master (comma-separated)
    const sqlTripTypes = `
      SELECT DISTINCT trip_type_id 
      FROM trip_master 
      WHERE delete_flag = 0 AND trip_type_id IS NOT NULL AND trip_type_id != ''
    `;

    connection.query(sqlTripTypes, async (tripError, tripResult) => {
      if (tripError) {
        return reject(tripError.message);
      }

      // Step 2: Parse comma-separated values and get unique trip_type_ids
      const tripTypeIdsSet = new Set();

      tripResult.forEach(item => {
        if (item.trip_type_id) {
          // Split by comma and trim whitespace
          const ids = item.trip_type_id.split(',').map(id => id.trim());
          ids.forEach(id => {
            if (id) tripTypeIdsSet.add(id);
          });
        }
      });

      const tripTypeIds = Array.from(tripTypeIdsSet);

      // ✅ If no trip types found, return empty array
      if (tripTypeIds.length === 0) {
        return resolve([]);
      }

      // Step 3: Fetch trip_type details for those IDs
      const sqlSelect = `
        SELECT trip_type_id, name_english, name_arabic, image, vector_image, createtime 
        FROM trip_type_master 
        WHERE delete_flag = 0 AND trip_type_id IN (?) 
        ORDER BY trip_type_id DESC
      `;

      connection.query(sqlSelect, [tripTypeIds], async (error, result) => {
        if (error) {
          return reject(error.message);
        }

        // ✅ Return empty array if no records
        if (result.length === 0) {
          return resolve([]);
        }

        const activity_arr = [];

        for (const data of result) {
          activity_arr.push({
            trip_type_id: data.trip_type_id,
            name_english: [data.name_english, data.name_arabic],
            image: data.image,
            vector_image: data.vector_image,
            createtime: moment(data.createtime).format("DD-MM-YYYY HH:mm A"),
          });
        }

        resolve(activity_arr);
      });
    });
  });
}


// function for fetch banner
async function getAllBanner(entity_type) {
  return new Promise((resolve, reject) => {

    let sqlSelect = `
      SELECT 
        b.banner_id, 
        b.image, 
        b.type, 
        b.trip_id, 
        b.link,
        b.entity_type,

        CASE 
          WHEN b.entity_type = 0 THEN t.advertisement_type
          ELSE NULL
        END AS advertisement_type

      FROM banner_master b

      LEFT JOIN trip_master t 
        ON b.trip_id = t.trip_id 
        AND b.entity_type = 0

      WHERE b.delete_flag = 0
      AND b.entity_type = ?

      ORDER BY b.banner_id DESC
    `;

    connection.query(sqlSelect, [entity_type], async (error, result) => {

      if (error) {
        reject(error.message);
      } else {

        let banner_arr = [];

        if (result.length > 0) {

          for (let data of result) {

            banner_arr.push({
              banner_id: data.banner_id,
              image: data.image,
              link: data.link,
              type: data.type,
              trip_id: data.trip_id,
              entity_type: data.entity_type,

              advertisement_type: data.advertisement_type || null,

              type_label: "0 = general, 1 = owner"
            });

          }

          resolve(banner_arr);

        } else {
          resolve([]);
        }

      }

    });

  });
}


async function getAllDestinations() {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT destination_id,destination_image, destination_english , destination_arabic FROM destination_master WHERE delete_flag = 0 order by destination_id desc";

    connection.query(sqlSelect, async (error, result) => {
      if (error) {
        reject(error.message);
      } else {

        let destination_arr = [];

        if (result.length > 0) {

          for (let data of result) {

            const avgRating = await getDestinationAvgRating(data.destination_id);

            destination_arr.push({
              destination_id: data.destination_id,
              destination_image: data.destination_image,
              destination_english: [
                data.destination_english,
                data.destination_arabic,
              ],
              rating: avgRating,
            });

          }

          // ✅ SORT BY HIGHEST RATING
          destination_arr.sort((a, b) => b.rating - a.rating);

          resolve(destination_arr);

        } else {
          resolve("NA");
        }
      }
    });
  });
}

// async function getAllActiveDestinations() {
//   return new Promise((resolve, reject) => {
//     // Step 1: Get all distinct destination IDs from trip_master
//     const sqlTripDestinations = `
//       SELECT DISTINCT destination_id 
//       FROM trip_master 
//       WHERE delete_flag = 0
//     `;

//     connection.query(sqlTripDestinations, async (tripError, tripResult) => {
//       if (tripError) {
//         return reject(tripError.message);
//       }

//       const destinationIds = tripResult.map(item => item.destination_id);

//       // ✅ If no destinations found, return empty array (not error)
//       if (destinationIds.length === 0) {
//         return resolve([]);
//       }

//       // Step 2: Fetch destination details for those IDs
//       const sqlSelect = `
//         SELECT destination_id, destination_image, destination_english, destination_arabic 
//         FROM destination_master 
//         WHERE delete_flag = 0 AND destination_id IN (?) 
//         ORDER BY destination_id DESC
//       `;

//       connection.query(sqlSelect, [destinationIds], async (error, result) => {
//         if (error) {
//           return reject(error.message);
//         }

//         // ✅ Return empty array if no records
//         if (result.length === 0) {
//           return resolve([]);
//         }

//         const destination_arr = [];

//         for (const data of result) {
//           const avgRating = await getDestinationAvgRating(data.destination_id);
//           destination_arr.push({
//             destination_id: data.destination_id,
//             destination_image: data.destination_image,
//             destination_english: [
//               data.destination_english,
//               data.destination_arabic,
//             ],
//             rating: avgRating,
//           });
//         }

//         resolve(destination_arr);
//       });
//     });
//   });
// }




// fucntion for fetch all destinations

async function getAllActiveDestinations() {
  return new Promise((resolve, reject) => {

    // Step 1: Get all distinct destination IDs from trip_master
    const sqlTripDestinations = `
      SELECT DISTINCT destination_id 
      FROM trip_master 
      WHERE delete_flag = 0
    `;

    connection.query(sqlTripDestinations, async (tripError, tripResult) => {

      if (tripError) {
        return reject(tripError.message);
      }

      const destinationIds = tripResult.map(item => item.destination_id);

      // If no destinations found
      if (destinationIds.length === 0) {
        return resolve([]);
      }

      // Step 2: Fetch destination details
      const sqlSelect = `
        SELECT destination_id, destination_image, destination_english, destination_arabic
        FROM destination_master
        WHERE delete_flag = 0 
        AND destination_id IN (?)
        ORDER BY destination_id DESC
      `;

      connection.query(sqlSelect, [destinationIds], async (error, result) => {

        if (error) {
          return reject(error.message);
        }

        if (result.length === 0) {
          return resolve([]);
        }

        const destination_arr = [];

        for (const data of result) {

          const avgRating = await getDestinationAvgRating(data.destination_id);

          destination_arr.push({
            destination_id: data.destination_id,
            destination_image: data.destination_image,
            destination_english: [
              data.destination_english,
              data.destination_arabic
            ],
            rating: avgRating
          });

        }

        // ✅ SORT BY HIGHEST RATING
        destination_arr.sort((a, b) => b.rating - a.rating);

        resolve(destination_arr);

      });

    });

  });
}

async function getAllBoats() {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT boat_id, boat_image, boat_name_english, boat_name_arabic, boat_name_french , boat_name_italian, boat_name_korean FROM boat_master WHERE delete_flag = 0 order by boat_id desc";
    connection.query(sqlSelect, async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        let boat_arr = [];
        if (result.length > 0) {
          for (let data of result) {
            boat_arr.push({
              boat_id: data.boat_id,
              boat_image: data.boat_image,
              boat_name_english: [
                data.boat_name_english,
                data.boat_name_arabic,
                data.boat_name_french,
                data.boat_name_italian,
                data.boat_name_korean,
              ],
            });
          }
          resolve(boat_arr);
        } else {
          resolve("NA");
        }
      }
    });
  });
}
// API for fetch all destinations
const viewAllDestination = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckUser.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    const destination_arr = await getAllDestinations();
    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      destination_arr: destination_arr,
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
// API for fetch all boats
const viewAllBoats = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckUser.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    const boat_arr = await getAllBoats();
    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      boat_arr: boat_arr,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
}


// fetch all trips according boat id
const fetchTripByBoat = async (request, response) => {
  const { user_id, boat_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!boat_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "boat_id",
      });
    }
    // Check if user exists and is active
    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckUser.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    // Fetch trips based on destination
    const trips = await new Promise((resolve, reject) => {
      const query = `
                SELECT tm.trip_id, tm.trip_date, tm.dates, tm.trip_image, 
                       tm.trip_name_english, tm.trip_name_arabic, tm.trip_name_french, tm.trip_name_italian, tm.trip_name_korean, 
                       tm.max_people, tm.price_per_hour, tm.latitude, tm.longitude,
                       bm.boat_name_english, bm.boat_name_arabic, bm.boat_name_french, bm.boat_name_italian, bm.boat_name_korean, 
                       dm.destination_english, dm.destination_arabic, dm.destination_french, dm.destination_italian, dm.destination_korean 
                FROM trip_master tm 
                JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                WHERE tm.delete_flag = 0 AND tm.boat_id = ?
            `;
      connection.query(query, [boat_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (trips.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        trip_arr: [],
      });
    }
    const today = moment().format("YYYY-MM-DD");
    const isWeekend = [6, 7].includes(new Date().getDay());
    let trip_arr = [];
    let total_rating = 0;
    await Promise.all(
      trips.map(async (trip) => {
        let query = "";
        if (trip.trip_date == 0) {
          query = `  SELECT tm.trip_id, tm.trip_date, tm.dates, tm.trip_image, 
                       tm.trip_name_english, tm.trip_name_arabic, tm.trip_name_french, tm.trip_name_italian, tm.trip_name_korean, 
                       tm.max_people, tm.price_per_hour, tm.latitude, tm.longitude,
                       bm.boat_name_english, bm.boat_name_arabic, bm.boat_name_french, bm.boat_name_italian, bm.boat_name_korean, 
                       dm.destination_english, dm.destination_arabic, dm.destination_french, dm.destination_italian, dm.destination_korean 
                FROM trip_master tm 
                JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                WHERE tm.delete_flag = 0  AND tm.trip_id = ?`;
        } else if (trip.trip_date == 1) {
          query = `  SELECT tm.trip_id, tm.trip_date, tm.dates, tm.trip_image, 
                       tm.trip_name_english, tm.trip_name_arabic, tm.trip_name_french, tm.trip_name_italian, tm.trip_name_korean, 
                       tm.max_people, tm.price_per_hour, tm.latitude, tm.longitude,
                       bm.boat_name_english, bm.boat_name_arabic, bm.boat_name_french, bm.boat_name_italian, bm.boat_name_korean, 
                       dm.destination_english, dm.destination_arabic, dm.destination_french, dm.destination_italian, dm.destination_korean 
                FROM trip_master tm 
                JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                WHERE tm.delete_flag = 0 AND FIND_IN_SET('${today}', dates) AND tm.trip_id = ?`;
        } else if (isWeekend && trip.trip_date == 2) {
          query = `  SELECT tm.trip_id, tm.trip_date, tm.dates, tm.trip_image, 
                       tm.trip_name_english, tm.trip_name_arabic, tm.trip_name_french, tm.trip_name_italian, tm.trip_name_korean, 
                       tm.max_people, tm.price_per_hour, tm.latitude, tm.longitude,
                       bm.boat_name_english, bm.boat_name_arabic, bm.boat_name_french, bm.boat_name_italian, bm.boat_name_korean, 
                       dm.destination_english, dm.destination_arabic, dm.destination_french, dm.destination_italian, dm.destination_korean 
                FROM trip_master tm 
                JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
        }
        if (query) {
          const tripData = await new Promise((resolve, reject) => {
            connection.query(query, [trip.trip_id], (err, res) => {
              if (err) reject(err);
              else resolve(res);
            });
          });
          for (const tripInfo of tripData) {
            const rating = await fetchTripRating(tripInfo.trip_id);
            total_rating += rating.total_rating;
            trip_arr.push({
              trip_id: tripInfo.trip_id,
              trip_image: tripInfo.trip_image,
              trip_name_english: [
                tripInfo.trip_name_english,
                tripInfo.trip_name_arabic,
                tripInfo.trip_name_french,
                tripInfo.trip_name_italian,
                tripInfo.trip_name_korean,
              ],
              price_per_hour: tripInfo.price_per_hour,
              max_people: tripInfo.max_people,
              boat_name_english: [
                tripInfo.boat_name_english,
                tripInfo.boat_name_arabic,
                tripInfo.boat_name_french,
                tripInfo.boat_name_italian,
                tripInfo.boat_name_korean,
              ],
              destination_english: [
                tripInfo.destination_english,
                tripInfo.destination_arabic,
                tripInfo.destination_french,
                tripInfo.destination_italian,
                tripInfo.destination_korean,
              ],
              latitude: tripInfo.latitude,
              longitude: tripInfo.longitude,
              rating: rating.total_rating,
            });
          }
        }
      })
    );
    const average_rating = trip_arr.length ? total_rating / trip_arr.length : 0;
    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      overall_rating: average_rating,
      trip_arr,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}


const fetchTripByDestinationActivity = async (request, response) => {
  const {
    user_id,
    destination_id,
    activity_id,
    date,
    pickup_location,
    advertisement_type,
    addone_id,
  } = request.query;

  try {
    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    if (!destination_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "destination_id",
      });
    // if (!activity_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'activity_id' });

    const CheckUser = await new Promise((resolve, reject) => {
      connection.query(
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1",
        [user_id],
        (err, result) => (err ? reject(err) : resolve(result))
      );
    });
    // if (!CheckUser.length)
    //   return response
    //     .status(200)
    //     .json({ success: false, msg: languageMessage.msgUserNotFound });
    // if (CheckUser[0].active_flag === 0)
    //   return response.status(200).json({
    //     success: false,
    //     msg: languageMessage.accountdeactivated,
    //     active_status: 0,
    //   });

    const CheckDestination = await new Promise((resolve, reject) => {
      connection.query(
        "SELECT destination_id, destination_english, destination_arabic FROM destination_master WHERE destination_id = ? AND delete_flag = 0",
        [destination_id],
        (err, result) => (err ? reject(err) : resolve(result))
      );
    });
    if (!CheckDestination.length)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "Destination",
      });

    // const CheckActivity = await new Promise((resolve, reject) => {
    //     connection.query(
    //         "SELECT trip_type_id FROM trip_type_master WHERE trip_type_id = ? AND delete_flag = 0",
    //         [activity_id],
    //         (err, result) => (err ? reject(err) : resolve(result))
    //     );
    // });
    // if (!CheckActivity.length) return response.status(200).json({ success: false, msg: languageMessage.msgDataNotFound, key: "Activity" });

    const averageRatingResult = await new Promise((resolve, reject) => {
      const query = `SELECT AVG(rm.total_rating) AS average_rating FROM rating_review_master rm JOIN trip_master tm ON rm.trip_id = tm.trip_id WHERE tm.destination_id = ? AND rm.delete_flag = 0`;
      connection.query(query, [destination_id], (err, result) =>
        err ? reject(err) : resolve(result)
      );
    });

    const avgRating = averageRatingResult[0].average_rating || 0;
    const destination_arr = [
      CheckDestination[0].destination_english,
      CheckDestination[0].destination_arabic,
    ];

    // Build main query and parameters
    // let query = `
    //     SELECT tm.trip_id, tm.advertisement_type, tm.trip_date, tm.dates, tm.trip_image,
    //            tm.max_people, tm.price_per_hour, tm.latitude, tm.pickup_point, tm.longitude,
    //            bm.boat_name_english, bm.boat_name_arabic,
    //            dm.destination_english, dm.destination_arabic
    //     FROM trip_master tm
    //     JOIN boat_master bm ON tm.boat_id = bm.boat_id
    //     JOIN destination_master dm ON tm.destination_id = dm.destination_id
    //     WHERE tm.delete_flag = 0
    //       AND tm.destination_id = ?
    //       AND  FIND_IN_SET(?, tm.trip_type_id)
    // `;

    // const queryParams = [destination_id, activity_id];

    let query = `SELECT tm.trip_id, tm.advertisement_type, tm.trip_date, tm.dates, tm.trip_image, tm.discount, tm.coupon_discount, ci.city_name, ci.city_name_arabic, tm.max_people, tm.price_per_hour, tm.latitude, tm.pickup_point, tm.advertisement_type, tm.longitude,bm.boat_name_english, bm.boat_name_arabic,dm.destination_english, dm.destination_arabic FROM trip_master tm JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN destination_master dm ON tm.destination_id = dm.destination_id JOIN city_master ci ON tm.city_id = ci.city_id WHERE tm.delete_flag = 0 AND tm.destination_id = ?`;

    var queryParams = [];

    if (activity_id) {
      const activityIds = activity_id
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id !== "");
      if (activityIds.length > 0) {
        const activityConditions = activityIds
          .map(() => `FIND_IN_SET(?, REPLACE(tm.trip_type_id, ' ', '')) > 0`)
          .join(" AND ");
        query += ` AND (${activityConditions})`;
      }

      queryParams = [destination_id, ...activityIds];
    } else {
      queryParams = [destination_id];
    }

    if (pickup_location) {
      query += ` AND tm.pickup_point = ?`;
      queryParams.push(pickup_location);
    }

    if (advertisement_type) {
      query += ` AND tm.advertisement_type = ?`;
      queryParams.push(advertisement_type);
    }

    if (addone_id) {
      const addonIds = addone_id
        .split(",")
        .map((id) => Number(id.trim()))
        .filter((id) => !isNaN(id));
      if (addonIds.length > 0) {
        const addonTripSubQuery = `
                    SELECT trip_id FROM trip_addon_master
                    WHERE addon_id IN (${addonIds.join(",")})
                      AND delete_flag = 0
                    GROUP BY trip_id
                    HAVING COUNT(DISTINCT addon_id) = ${addonIds.length}
                `;
        query += ` AND tm.trip_id IN (${addonTripSubQuery})`;
      }
    }

    if (date) {
      const inputDate = moment(date, "YYYY-MM-DD");
      const dayOfWeek = inputDate.format("dddd");
      query += `
              AND (
                tm.trip_date = 0
                OR (tm.trip_date = 1 AND FIND_IN_SET(?, tm.dates))
                OR (tm.trip_date = 2 AND (? = 'Friday' OR ? = 'Saturday'))
              )
            `;
      queryParams.push(date, dayOfWeek, dayOfWeek);
    }

    query += ` order by tm.trip_id desc`;

    connection.query(query, queryParams, async (error, result) => {
      if (error) {
        return response.status(500).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: error.message,
        });
      }

      if (!result.length) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataNotFound,
          trip_arr: "NA",
          destination_arr,
          destinationRating: parseFloat(avgRating).toFixed(2),
        });
      }

      const trip_arr = [];
      for (const data of result) {
        const tripRating = await getTripAverageAndTotalRating(data.trip_id);
        trip_arr.push({
          trip_id: data.trip_id,
          trip_date_code: data.trip_date,
          trip_date_description:
            "0 = all days , 1 = choose dates , 2 weekend(fri - sat)",
          dates: data.dates,
          activity_id: data.activity_id,
          trip_image: data.trip_image,
          max_people: data.max_people,
          advertisement_type: data.advertisement_type,
          city_name: [data.city_name, data.city_name_arabic],
          discount: data.discount,
          coupon_discount: data.coupon_discount,
          price_per_hour: data.price_per_hour,
          pickup_point: data.pickup_point,
          latitude: data.latitude,
          longitude: data.longitude,
          boat_name: data.boat_name_english,
          destination: [data.destination_english, data.destination_arabic],
          // advertisement_type: data.advertisement_type,
          advertisement_type_label: "0 = private , 1 = public",
          favourite_status: await getFavouriteStatus(user_id, data.trip_id),
          favourite_status_label: "o for not favourite, 1 for favourite",
          rating: tripRating,
        });
      }

      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        trip_arr,
        destination_arr,
        destinationRating: parseFloat(avgRating).toFixed(2),
      });
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};

async function fetchTripRating(trip_id) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT `rating_review_id`, `user_id`, `trip_id`, `time`, `clean`, `captain`, `hospitality`, `food`, `equipment`, `entertainment`, `review`, `delete_flag`, `createtime`, `updatetime`, `mysqltime` FROM `rating_review_master` WHERE trip_id = ?";
    connection.query(sqlSelect, [trip_id], async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        if (result.length > 0) {
          let total_rating;
          for (let data of result) {
            total_rating =
              (data.time +
                data.clean +
                data.captain +
                data.hospitality +
                data.food +
                data.equipment +
                data.entertainment) /
              7;
          }
          let average_rating = total_rating / result.length;
          resolve({ total_rating, average_rating });
        } else {
          resolve({ total_rating: 0, average_rating: 0 });
        }
      }
    });
  });
}
// get all content
const getContent = async (request, response) => {
  let { language_id } = request.query;
  try {
    // const webPath = 'http://localhost:3001/'
    const webPath = "https://aventra-co.com/app/server/userAPI/";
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
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "content_id",
      });
    }
    if (!content_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "content_type",
      });
    }
    let checkContent;
    if (language_id == 0) {
      checkContent =
        "SELECT content_id, content_type, content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
    } else if (language_id == 1) {
      console.log("vikas");
      checkContent =
        "SELECT content_id, content_type, content_2 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
    } else if (language_id == 2) {
      checkContent =
        "SELECT content_id, content_type, content_3 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
    } else if (language_id == 3) {
      checkContent =
        "SELECT content_id, content_type, content_4 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
    } else if (language_id == 4) {
      checkContent =
        "SELECT content_id, content_type, content_5 as content, createtime FROM content_master WHERE delete_flag = 0 AND content_type = ?";
    }
    connection.query(checkContent, [content_type], async (err, res) => {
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
          .json({ success: false, msg: languageMessage.msgDataNotFound });
      }
      if (res.length > 0) {
        let content_en = res[0].content;
        let new12 =
          '<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src * data: gap: content:"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, minimal-ui"><title>Data</title></head><body style="word-break: break-all;">' +
          content_en +
          "</body></html>";
        return response.status(200).send(new12);
      }
      // if (language_id == 1) {
      //     let content_french = res[0].content_3;
      //     let new12 = '<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src * data: gap: content:"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, minimal-ui"><title>Data</title></head><body style="word-break: break-all;">' + content_french + '</body></html>';
      //     return response.status(200).send(new12)
      // }
      else {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgDataNotFound });
      }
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
//Add contact us
const addContactUs = async (request, response) => {
  const { user_id, name, email, message } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!name) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "name",
      });
    }
    if (!message) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "message",
      });
    }
    const AdminData = await new Promise((resolve, reject) => {
      let fetch =
        "SELECT name , email, f_name FROM user_master WHERE user_type = 0";
      connection.query(fetch, async (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result[0]);
        }
      });
    });
    const checkUser =
      "SELECT user_id, active_flag, email, name FROM  user_master WHERE  user_id = ? AND delete_flag =0";
    connection.query(checkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (res.length == 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (res[0].active_flag == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      const insertSql =
        "INSERT INTO contact_us_master (user_id, name, email, message, createtime, updatetime) VALUES(?, ?, ?, ?, ?, ?)";
      connection.query(
        insertSql,
        [user_id, name, email, message, createtime, updatetime],
        async (err1, res1) => {
          if (err1) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err1.message,
            });
          }
          if (res1.affectedRows === 0) {
            return response
              .status(200)
              .json({ success: false, msg: languageMessage.ContactNotSend });
          }
          if (res1.affectedRows > 0) {
            const postData = {
              admin_name: AdminData.name,
              userEmail: AdminData.email,
              fromName: res[0].name,
              useremail: res[0].email,
              message: message,
              title: "Contact Us",
              app_name: "Aventra",
              app_logo: "",
            };
            const MailSend = await contactUsMailer(postData);
            console.log(MailSend);
            return response
              .status(200)
              .json({ success: true, msg: languageMessage.ContactUsSend });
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
}

const sendReminderEmails = async (request, response) => {
  const { user_id, email } = request.body
  try {
    if (!user_id) {
      return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' })
    }
    if (!email) {
      return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'email' })
    }
    const CheckUser = await new Promise((resolve, reject) => {
      connection.query(
        "SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1",
        [user_id],
        (err, result) => (err ? reject(err) : resolve(result))
      );
    });

    if (CheckUser.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound })
    }

    let fetchAdminEmail = await new Promise((resolve, reject) => {
      let fetchquery = `SELECT email, name FROM user_master WHERE user_type = 0 AND delete_flag = 0 AND user_id = 1`
      connection.query(fetchquery, async (error, result) => {
        if (error) {
          reject(error)
        } else {
          resolve(result[0])
        }
      })
    })

    if (fetchAdminEmail.length == 0) {
      return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound, key: 'Admin email' })
    }
    let todaysDate = moment().format('YYYY-MM-DD')
    let checkDataExist = await new Promise((resolve, reject) => {
      let checkQuery = `SELECT date, user_id from email_reminder_master WHERE user_id = ? AND date = ? AND delete_flag = 0`
      connection.query(checkQuery, [user_id, todaysDate], async (err, res) => {
        if (err) {
          reject(err)
        } else {
          resolve(res)
        }
      })
    })

    if (checkDataExist.length > 0) {
      return response.status(200).json({ success: true, msg: "You have already sent the reminder today." })
    }

    let insertSql = `INSERT INTO email_reminder_master(user_id, date, createtime, updatetime) VALUES (?,?, now(), now())`
    connection.query(insertSql, [user_id, todaysDate], async (err1, res1) => {
      if (err1) {
        return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err1.message })
      }
      if (res1.affectedRows > 0) {
        let postData = {
          admin_name: fetchAdminEmail.name,
          adminEmail: fetchAdminEmail.email,
          useremail: email,
          userName: CheckUser[0].name,
          title: "Message Reminder",
          app_logo: process.env.APP_LOGO,
          app_name: "Aventra"
        }

        const MailSend = await sendEmailToAdmin(postData);
        console.log(MailSend);
        return response
          .status(200)
          .json({ success: true, msg: "Reminder email sent Successfully", postData, MailSend });

      }
    })


  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}


const viewTripById = async (request, response) => {
  const { user_id, trip_id } = request.query
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    let CheckTrip = await new Promise((resolve, reject) => {
      let check =
        "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
      connection.query(check, [trip_id], async (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    if (CheckTrip.length == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "check trip",
      });
    }

    let ViewTrip = await new Promise((resolve, reject) => {
      let tripQuery =
        "SELECT um.name,um.owner_company_name, um.f_name,um.l_name,um.image,um.address,tm.trip_id, tm.user_id,tm.longitude,tm.latitude, tm.trip_name_english, tm.trip_image, tm.advertisement_type, tm.captain_name_english,tm.contact_number, tm.gender, tm.country_id, tm.trip_type_id, tm.coupon_discount, tm.boat_id, tm.city_id, tm.pickup_point,tm.max_people,tm.description_arabic, tm.description_english,tm.coupon_discount, tm.discount, tm.trip_time, tm.from_time, tm.to_time, tm.price_per_hour, tm.minimum_hours,tm.dates, tm.idle_hours, tm.trip_date, tm.dates, tm.destination_id, tm.free_to_cancel,tm.createtime , cm.country_name, cm.country_name_arabic, ci.city_name, ttm.name_english AS trip_type_name,bm.boat_registration_number,bm.boat_year,bm.boat_size,bm.boat_capacity,bm.cabins,bm.toilet, bm.boat_name_english, bm.boat_id, bm.boat_brand, dm.destination_english, dm.destination_arabic FROM trip_master tm JOIN country_master cm ON tm.country_id = cm.country_id JOIN city_master ci ON tm.city_id = ci.city_id JOIN boat_master bm ON tm.boat_id = bm.boat_id JOIN trip_type_master ttm ON tm.trip_type_id = ttm.trip_type_id JOIN destination_master dm ON tm.destination_id = dm.destination_id JOIN user_master as um ON um.user_id = tm.user_id WHERE tm.delete_flag = 0 AND tm.trip_id = ?";
      connection.query(tripQuery, [trip_id], async (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });

    if (ViewTrip.length == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        trip_arr: [],
        key: "trip arr",
      });
    }

    let tripImages = await new Promise((resolve, reject) => {
      let imageQuery =
        "SELECT trip_image_id , image FROM trip_image_master WHERE trip_id = ?";
      connection.query(imageQuery, [trip_id], async (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });

    const groupedAddons = [];
    let tripAddons = await new Promise((resolve, reject) => {
      const addonQuery = `
        SELECT tam.trip_addon_id,am.image as addon_image, tam.addon_id, tam.addon_subcategory_id, tam.trip_id, tam.price, tam.createtime,
            am.addon_name,am.addon_name_arabic, asm.sub_category_name,asm.sub_category_name_arabic, asm.image 
        FROM trip_addon_master tam 
        LEFT JOIN addon_master am ON tam.addon_id = am.addon_id 
        LEFT JOIN addon_subcategory_master asm ON tam.addon_subcategory_id = asm.addon_subcategory_id 
        WHERE tam.trip_id = ? AND tam.delete_flag = 0
      `;
      connection.query(addonQuery, [trip_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    tripAddons.forEach((addon) => {
      const ratingsName = [addon.addon_name, addon.addon_name_arabic] || "Others";
      const addonName = addon.addon_name;
      const subAddon = {
        addon_subcategory_id: addon.addon_subcategory_id,
        subAddon_name: [addon.sub_category_name, addon.sub_category_name_arabic] || "NA",
        price: addon.price ? Number(addon.price).toFixed(2) : "0.00",
        quantity: 0,
        total_price: addon.price ? Number(addon.price).toFixed(2) : "0.00",
        image: addon.image || null,
      };

      const existingAddon = groupedAddons.find(
        (item) => item.addon_name1 === addonName
      );

      if (existingAddon) {
        existingAddon.subAddons.push(subAddon);
      } else {
        groupedAddons.push({
          addon_id: addon.addon_id,
          addon_name: ratingsName,
          addon_name1: addon.addon_name,
          addon_image: addon.addon_image,
          subAddons: [subAddon],
        });
      }
    });

    const data = ViewTrip[0];

    // ------------------- FIX: Handle date_arr safely for trip_time == 1 -------------------
    let date_arr = [];

    if (Number(data.trip_time) === 1) {
      // Fixed-time trip — no slot_master lookup needed
      date_arr = data.dates
        ? data.dates.split(",").map((d) => require("moment")(d).format("YYYY-MM-DD"))
        : [];
    } else {
      // Keep your original complex slot/unavailability logic unchanged
      try {
        // Helper function
        const isTimeOverlap = (start1, end1, start2, end2) => {
          return start1 < end2 && end1 > start2;
        };

        const unavailableRows = await new Promise((resolve, reject) => {
          connection.query(
            "SELECT date FROM unavailability_master WHERE boat_id = ? AND delete_flag = 0 AND type = 0",
            [data.boat_id],
            (err, res) => (err ? reject(err) : resolve(res || []))
          );
        });

        const unavailableDates = (unavailableRows || [])
          .map((r) =>
            r && r.date ? require("moment")(r.date).format("YYYY-MM-DD") : null
          )
          .filter(Boolean);

        const unavailableHours = await new Promise((resolve, reject) => {
          connection.query(
            "SELECT date, from_time, to_time FROM unavailability_master WHERE boat_id = ? AND delete_flag = 0 AND type = 1",
            [data.boat_id],
            (err, res) => (err ? reject(err) : resolve(res || []))
          );
        });

        const tripSlots = await new Promise((resolve, reject) => {
          connection.query(
            "SELECT start_time, end_time FROM slot_master WHERE trip_id = ?",
            [trip_id],
            (err, res) => (err ? reject(err) : resolve(res || []))
          );
        });

        // Your original logic below...
        if (Number(data.trip_date) === 1) {
          const tripDates = data.dates
            ? data.dates.split(",").map((d) => d.trim()).filter(Boolean)
            : [];

          const tripDatesNormalized = tripDates.map((d) =>
            require("moment")(d).format("YYYY-MM-DD")
          );

          let availableDates = tripDatesNormalized.filter(
            (d) => !unavailableDates.includes(d)
          );

          if (unavailableHours.length > 0 && tripSlots.length > 0) {
            availableDates = availableDates.filter((date) => {
              const dateUnavailableHours = unavailableHours.filter(
                (uh) =>
                  require("moment")(uh.date).format("YYYY-MM-DD") === date
              );

              if (dateUnavailableHours.length === 0) return true;

              const hasOverlap = dateUnavailableHours.some((unavailableHour) => {
                return tripSlots.some((slot) => {
                  return isTimeOverlap(
                    unavailableHour.from_time,
                    unavailableHour.to_time,
                    slot.start_time,
                    slot.end_time
                  );
                });
              });

              return !hasOverlap;
            });
          }

          date_arr = availableDates;
        } else {
          date_arr = unavailableDates;
        }

        date_arr = Array.from(new Set(date_arr)).sort();
      } catch (e) {
        console.error("Error fetching date_arr:", e && e.message ? e.message : e);
        date_arr = [];
      }
    }
    // ---------------------------------------------------------------------------

    var trip_arr = {
      tripImages: tripImages ? tripImages : "NA",
      boat_id: data.boat_id,
      max_people: data.max_people,
      rating: await getTripAverageAndTotalRating(data.trip_id),
      trip_id: data.trip_id,
      trip_name_arabic: data.trip_name_arabic,
      trip_image: data.trip_image,
      advertisement_type: data.advertisement_type,
      advertisement_type_label: "0 = private , 1 = public",
      captain_name_english: data.captain_name_english,
      contact_number: data.contact_number,
      contact_number: data.gender,
      gender_label: "0 = male , 1 = female , 2 = other",
      pickup_point: data.pickup_point,
      latitude: data.latitude,
      longitude: data.longitude,
      description_english: [data.description_english, data.description_arabic],
      price_per_hour: data.price_per_hour
        ? Number(data.price_per_hour).toFixed(2)
        : "0.00",
      coupon_discount: data.coupon_discount,
      discount: data.discount,
      owner_id: data.user_id,
      owner_company_name: data.owner_company_name,
      owner_name: data.name,
      f_name: data.f_name,
      l_name: data.l_name,
      image: data.image,
      address: data.address,
      addone: await getTripAddon(data.trip_id),
      trip_time: data.trip_time,
      minimum_hours: data.minimum_hours,
      slot:
        data.trip_time == 0
          ? await getTripSlots(data.trip_id, data.advertisement_type)
          : await getFixedSlots(data.trip_id, data.advertisement_type),
      dates: data.dates,
      trip_date: data.trip_date,
      trip_date_label: "0 = all, 1 = choose dates , 2 = weekend (fri-sat)",
      date_arr: date_arr,
      selected_addons: groupedAddons.length > 0 ? groupedAddons : "NA",
      boat_name_english: data.boat_name_english,
      boat_registration_number: data.boat_registration_number,
      boat_brand: data.boat_brand,
      toilet: data.toilet,
      favourite_status: await getFavouriteStatus(user_id, trip_id),
      favourite_status_label: "0 for not favourite, 1 for favourite",
      cabins: data.cabins,
      boat_capacity: data.boat_capacity,
      boat_size: data.boat_size,
      boat_year: data.boat_year,
      destination: [data.destination_english, data.destination_arabic],
    };

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      trip_arr: trip_arr,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "in catch block",
    });
  }
}




const getHoursArray = (from_time, to_time) => {
  let start = moment(from_time, "HH:mm:ss");
  let end = moment(to_time, "HH:mm:ss");
  let totalHours = end.diff(start, "hours");
  return Array.from({ length: totalHours }, (_, i) => i + 1);
};

async function getFavouriteStatus(user_id, trip_id) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT favourite_id, trip_id, user_id FROM favourite_master WHERE delete_flag = 0 AND  trip_id = ? AND user_id = ?";
    connection.query(sqlSelect, [trip_id, user_id], async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        if (result.length > 0) {
          resolve(1);
        } else {
          resolve(0);
        }
      }
    });
  });
}
async function getEquipmentData(item_id, price) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT equipment_id, equipment_english, equipment_arabic, equipment_french, equipment_italian, equipment_korean, delete_flag, createtime, updatetime, mysqltime FROM equipment_master WHERE equipment_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [item_id], async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        var equipment_arr = [];
        if (result.length > 0) {
          equipment_arr.push({
            equipment_id: result[0].equipment_id,
            equipment_english: [
              result[0].equipment_english,
              result[0].equipment_arabic,
              result[0].equipment_french,
              result[0].equipment_italian,
              result[0].equipment_korean,
            ],
            price: price,
          });
          resolve(equipment_arr.length > 0 ? equipment_arr[0] : "NA");
        } else {
          resolve("NA");
        }
      }
    });
  });
}
async function getFoodData(item_id, price) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT food_sub_category_id,food_category_id, food_sub_category_english, food_sub_category_arabic, food_sub_category_french, food_sub_category_italian, food_sub_category_korean FROM food_sub_category_master WHERE food_sub_category_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [item_id], async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        var food_arr = [];
        if (result.length > 0) {
          food_arr.push({
            food_sub_category_id: result[0].food_sub_category_id,
            food_category_id: result[0].food_category_id,
            food_sub_category_english: [
              result[0].food_sub_category_english,
              result[0].food_sub_category_arabic,
              result[0].food_sub_category_french,
              result[0].food_sub_category_italian,
              result[0].food_sub_category_korean,
            ],
            price: price,
          });
          resolve(food_arr.length > 0 ? food_arr[0] : "NA");
        } else {
          resolve("NA");
        }
      }
    });
  });
}
async function getActivityData(item_id, price) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT activity_id, activity_english , activity_arabic, activity_french, activity_italian, activity_korean FROM activity_master WHERE activity_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [item_id], async (error, result) => {
      if (error) {
        reject(error.message);
      } else {
        var activity_arr = [];
        if (result.length > 0) {
          activity_arr.push({
            activity_id: result[0].activity_id,
            activity_english: [
              result[0].activity_english,
              result[0].activity_arabic,
              result[0].activity_french,
              result[0].activity_italian,
              result[0].activity_korean,
            ],
            price: price,
          });
          resolve(activity_arr.length > 0 ? activity_arr[0] : "NA");
        } else {
          resolve("NA");
        }
      }
    });
  });
}
// fetch all food categories
const getAllFoodCategroy = async (request, response) => {
  try {
    const result = await new Promise((resolve, reject) => {
      let fetchcategory =
        "SELECT food_category_id , food_category_english , food_category_arabic , food_category_french , food_category_italian, food_category_korean FROM food_category_master WHERE delete_flag = 0";
      connection.query(fetchcategory, async (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
    let category_arr = [];
    if (result.length == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        category_arr: [],
      });
    }
    for (let data of result) {
      category_arr.push({
        food_category_id: data.food_category_id,
        food_category_english: [
          data.food_category_english,
          data.food_category_arabic,
          data.food_category_french,
          data.food_category_italian,
          data.food_category_korean,
        ],
      });
    }
    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      category_arr: category_arr,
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
// fetch food by category_id
const fetchfoodById = async (request, response) => {
  const { user_id, trip_id, category_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }
    if (!category_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "category_id",
      });
    }
    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckUser.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    const CheckTrip = await new Promise((resolve, reject) => {
      const check =
        "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
      connection.query(check, [trip_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckTrip.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgDataNotFound });
    }
    const checkFood = await new Promise((resolve, reject) => {
      const check =
        "SELECT trip_item_id, item_id FROM trip_item_master WHERE trip_id = ? AND type = 1 AND delete_flag = 0";
      connection.query(check, [trip_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (checkFood.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        food_arr: [],
      });
    }
    let food_arr = [];
    let foodPromises = checkFood.map((data) => {
      return new Promise((resolve, reject) => {
        const fetchFood = `SELECT food_sub_category_id, food_sub_category_english, food_sub_category_arabic, 
                    food_sub_category_french, food_sub_category_italian, food_sub_category_korean 
                    FROM food_sub_category_master 
                    WHERE food_sub_category_id = ? AND food_category_id = ? AND delete_flag = 0`;
        connection.query(fetchFood, [data.item_id, category_id], (err, res) => {
          if (err) {
            reject(err);
          } else {
            if (res.length > 0) {
              res.forEach((item) => {
                food_arr.push({
                  food_sub_category_id: item.food_sub_category_id,
                  food_sub_category_english: [
                    item.food_sub_category_english,
                    item.food_sub_category_arabic,
                    item.food_sub_category_french,
                    item.food_sub_category_italian,
                    item.food_sub_category_korean,
                  ],
                });
              });
            }
            resolve();
          }
        });
      });
    });
    await Promise.all(foodPromises);
    return response
      .status(200)
      .json({ success: true, msg: languageMessage.msgDataFound, food_arr });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
};
// fetch time solots
const fetchTimeSlots = async (request, response) => {
  const { user_id, trip_id, date } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }
    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckUser.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    let fetchTrip =
      "SELECT trip_id, trip_time, from_time, to_time, trip_date, dates, idle_hours, minimum_hours FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
    connection.query(fetchTrip, [trip_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (res.length > 0) {
        let slots = [];
        if (res[0].trip_date == 0 && res[0].trip_time == 0) {
          let fromTime = moment(res[0].from_time, "HH:mm:ss");
          let toTime = moment(res[0].to_time, "HH:mm:ss");
          slots = generateTimeSlots(
            fromTime,
            toTime,
            res[0].minimum_hours,
            res[0].idle_hours
          );
        }
        if (res[0].trip_time == 0 && res[0].trip_date == 1) {
          let tripDatesArray = res[0].dates
            ? res[0].dates.split(",").map((date) => date.trim())
            : [];
          if (tripDatesArray.includes(date)) {
            let fromTime = moment(res[0].from_time, "HH:mm:ss");
            let toTime = moment(res[0].to_time, "HH:mm:ss");
            slots = generateTimeSlots(
              fromTime,
              toTime,
              res[0].minimum_hours,
              res[0].idle_hours
            );
          }
        }
        if (res[0].trip_time == 0 && res[0].trip_date == 2) {
          let selectedDate = moment(date, "YYYY-MM-DD");
          let dayOfWeek = selectedDate.day();
          if (dayOfWeek === 5 || dayOfWeek === 6) {
            let fromTime = moment(res[0].from_time, "HH:mm:ss");
            let toTime = moment(res[0].to_time, "HH:mm:ss");
            slots = generateTimeSlots(
              fromTime,
              toTime,
              res[0].minimum_hours,
              res[0].idle_hours
            );
          }
        }
        if (res[0].trip_time == 1 && res[0].trip_date == 0) {
          let fromTime = moment(res[0].from_time, "HH:mm:ss");
          slots = generateFixedTimeSlots(fromTime, res[0].minimum_hours);
        }
        if (res[0].trip_time == 1 && res[0].trip_date == 1) {
          let tripDatesArray = res[0].dates
            ? res[0].dates.split(",").map((date) => date.trim())
            : [];
          if (tripDatesArray.includes(date)) {
            let fromTime = moment(res[0].from_time, "HH:mm:ss");
            slots = generateFixedTimeSlots(fromTime, res[0].minimum_hours);
          }
        }
        if (res[0].trip_time == 1 && res[0].trip_date == 2) {
          let selectedDate = moment(date, "YYYY-MM-DD");
          let dayOfWeek = selectedDate.day();
          if (dayOfWeek === 5 || dayOfWeek === 6) {
            let fromTime = moment(res[0].from_time, "HH:mm:ss");
            slots = generateFixedTimeSlots(fromTime, res[0].minimum_hours);
          }
        }
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          slots: slots,
        });
      } else {
        return response
          .status(200)
          .json({ success: false, msg: "Trip not found." });
      }
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};
// for open time slot
const generateTimeSlots = (from_time, to_time, minimum_hours, idle_hours) => {
  let slots = [];
  let current_time = moment(from_time, "hh:mm A");
  let end_time = moment(to_time, "hh:mm A");
  while (current_time.isBefore(end_time)) {
    let next_time = moment(current_time).add(
      minimum_hours + idle_hours,
      "hours"
    );
    slots.push(current_time.format("hh:mm A"));
    if (next_time.isAfter(end_time)) {
      break;
    }
    current_time = next_time;
  }
  return slots;
};
// for fixed time slot
const generateFixedTimeSlots = (from_time, minimum_hours) => {
  let slots = [];
  let startTime = moment(from_time, "hh:mm A");
  let endTime = moment(startTime).add(minimum_hours, "hours");
  let slot = `${startTime.format("hh:mm A")}`;
  slots.push(slot);
  return slots;
};


const tripBooking = async (request, response) => {
  const {
    user_id,
    trip_id,
    booking_date,
    booking_time,
    hours,
    hours_price,
    addon_total_amount,
    captain_fees,
    grand_total,
    addon_arr,
    transaction_id,
    coupon_code,
    discount,
    coupon_discount,
    slot_ids,
    ticket_count
  } = request.body;

  try {
    var addonArr = [];
    if (addon_arr) {
      addonArr =
        typeof addon_arr === "string" ? JSON.parse(addon_arr) : addon_arr;
      if (!Array.isArray(addonArr)) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.msg_empty_param,
          key: "addon_arr",
        });
      }
    }
    if (!transaction_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "transaction_id",
      });
    if (!addon_total_amount)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "addon_total_amount",
      });
    if (!captain_fees)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "captain_fees",
      });
    if (!grand_total)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "grand_total",
      });
    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    if (!trip_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    if (!booking_date)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "booking_date",
      });
    if (!booking_time)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "booking_time",
      });
    if (!hours)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "hours",
      });
    if (!hours_price)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "hours_price",
      });
    if (!ticket_count)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "ticket_count",
      });
    if (!slot_ids)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "slot_ids",
      });

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id,f_name,l_name active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckUser.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }
    const CheckTrip = await new Promise((resolve, reject) => {
      const query =
        "SELECT tm.user_id,tm.destination_id,tm.trip_type_id, tm.max_people, tm.boat_id, dm.destination_english FROM trip_master as tm JOIN destination_master dm ON tm.destination_id = dm.destination_id WHERE tm.trip_id = ? AND tm.delete_flag = 0";
      connection.query(query, [trip_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    if (CheckTrip.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "trip",
      });
    }

    let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");



    let max_people = CheckTrip[0].max_people;
    let slotArr = slot_ids.split(",").map(id => Number(id.trim()));
    let bookedCount = await getTicketCount(trip_id, booking_date, slotArr);

    let available_count = max_people - bookedCount;

    if (available_count <= 0) {
      return response.status(200).json({
        success: false,
        msg: [
          "No tickets available for the selected slot(s)",
          "No tickets available for the selected slot(s)"
        ]
      });
    }

    if (ticket_count > available_count) {
      return response.status(200).json({
        success: false,
        msg: [
          `Only ${available_count} tickets are available for the selected slot(s)`,
          `Only ${available_count} tickets are available for the selected slot(s)`
        ]
      });
    }



    let tripTypeId = CheckTrip[0].trip_type_id;


    let booking_id = await generateOTP(10);
    var owner_id = CheckTrip[0].user_id;
    let boat_id = CheckTrip[0].boat_id;
    var destinationEnglish = CheckTrip[0].destination_english;
    var username = CheckUser[0].f_name;
    let new_booking_date = booking_date + booking_time;
    var selectTrip =
      "SELECT random_booking_id, user_id, trip_id, date, hours, booking_time,hours_price, captain_fee, total_amount, addon_total_amount,transaction_id from trip_booking_master WHERE trip_id = ? AND user_id = ? AND date = ? AND delete_flag = 0 AND booking_time = ?";
    connection.query(
      selectTrip,
      [trip_id, user_id, booking_date, booking_time],
      async (error, resultTrip) => {
        if (error) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
          });
        }
        if (resultTrip.length <= 0 || resultTrip.length > 0) {
          let insertQuery = `INSERT INTO trip_booking_master(random_booking_id, user_id, trip_id, date, hours, booking_time,hours_price, captain_fee, total_amount, addon_total_amount,transaction_id, createtime, updatetime, trip_type_id, coupon_code, discount, coupon_discount, boat_id, ticket_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?,?,?,?,?,?)`;
          let values = [
            booking_id,
            user_id,
            trip_id,
            booking_date,
            hours,
            booking_time,
            hours_price,
            captain_fees,
            grand_total,
            addon_total_amount,
            transaction_id,
            newTime,
            newTime,
            tripTypeId,
            coupon_code,
            discount,
            coupon_discount,
            boat_id,
            ticket_count
          ];

          connection.query(insertQuery, values, (error, resultBooking) => {
            if (error) {
              return response.status(200).json({
                success: false,
                msg: languageMessage.internalServerError,
                error: error.message,
              });
            }
            if (resultBooking.affectedRows === 0) {
              return response
                .status(200)
                .json({ success: false, msg: languageMessage.msgDataNotFound });
            }
            let trip_booking_id = resultBooking.insertId;
            if (addonArr.length > 0) {
              const insertPromises = addonArr.map((item) => {
                return new Promise((resolve, reject) => {
                  const query = `INSERT INTO trip_booking_item_master(trip_booking_id, user_id, trip_id, addon_id, sub_addon_id,quantity, price_per_quantity, createtime, updatetime) VALUES (?, ?, ?, ?, ?, ?, ?,?,?)`;
                  const values = [
                    trip_booking_id,
                    user_id,
                    trip_id,
                    item.addon_id,
                    item.sub_addon_id,
                    item.quantity,
                    item.price,
                    newTime,
                    newTime,
                  ];
                  connection.query(query, values, (insertErr, insertRes) => {
                    if (insertErr) return reject(insertErr);
                    resolve(true);
                  });
                });
              });
              Promise.all(insertPromises)
                .then(() => {
                  const action = "trip_booking";
                  const action_id = trip_booking_id;

                  const sendNotification = async (
                    user_id_notification,
                    other_user_id_notification,
                    title,
                    message
                  ) => {
                    const action_data = {
                      user_id: user_id_notification,
                      other_user_id: other_user_id_notification,
                      action_id,
                      action,
                    };
                    var notification_arr = await new Promise((resolve) => {
                      getNotificationArrSingleOwner(
                        user_id_notification,
                        other_user_id_notification,
                        action,
                        action_id,
                        title,
                        title,
                        title,
                        title,
                        title,
                        message,
                        message,
                        message,
                        message,
                        message,
                        action_data,
                        (result) => resolve(result)
                      );
                    });
                    if (notification_arr && notification_arr.length !== 0) {
                      await oneSignalNotificationSendCallOwner([
                        notification_arr,
                      ]);
                    }
                  };
                  const sendNotification1 = async (
                    user_id_notification,
                    other_user_id_notification,
                    title,
                    message
                  ) => {
                    const action_data = {
                      user_id: user_id_notification,
                      other_user_id: other_user_id_notification,
                      action_id,
                      action,
                    };
                    var notification_arr = await new Promise((resolve) => {
                      getNotificationArrSingle(
                        user_id_notification,
                        other_user_id_notification,
                        action,
                        action_id,
                        title,
                        title,
                        title,
                        title,
                        title,
                        message,
                        message,
                        message,
                        message,
                        message,
                        action_data,
                        (result) => resolve(result)
                      );
                    });
                    if (notification_arr && notification_arr.length !== 0) {
                      await oneSignalNotificationSendCall([notification_arr]);
                    }
                  };
                  const messageForUser = `Your booking at ${destinationEnglish} is scheduled. Don't forget to bring your essentials!`;
                  const messageForOwner = `${username} booked a trip to ${destinationEnglish}!`;

                  Promise.all([
                    sendNotification1(
                      owner_id,
                      user_id,
                      "Trip Booking",
                      messageForUser
                    ),
                    sendNotification(
                      user_id,
                      owner_id,
                      "Trip Booking",
                      messageForOwner
                    ),
                  ])
                    .then(() => {
                      return response.status(200).json({
                        success: true,
                        msg: languageMessage.bookingAddedsuccessfully,
                      });
                    })
                    .catch((err) => {
                      return response.status(200).json({
                        success: true,
                        msg: languageMessage.bookingAddedsuccessfully,
                      });
                    });
                })
                .catch((err) => {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.bookingAddedUnsuccessfully,
                    error: err.message,
                  });
                });
            } else {
              const action = "trip_booking";
              const action_id = trip_booking_id;

              const sendNotification = async (
                user_id_notification,
                other_user_id_notification,
                title,
                message
              ) => {
                const action_data = {
                  user_id: user_id_notification,
                  other_user_id: other_user_id_notification,
                  action_id,
                  action,
                };
                var notification_arr = await new Promise((resolve) => {
                  getNotificationArrSingleOwner(
                    user_id_notification,
                    other_user_id_notification,
                    action,
                    action_id,
                    title,
                    title,
                    title,
                    title,
                    title,
                    message,
                    message,
                    message,
                    message,
                    message,
                    action_data,
                    (result) => resolve(result)
                  );
                });
                if (notification_arr && notification_arr.length !== 0) {
                  await oneSignalNotificationSendCallOwner([notification_arr]);
                }
              };
              const sendNotification1 = async (
                user_id_notification,
                other_user_id_notification,
                title,
                message
              ) => {
                const action_data = {
                  user_id: user_id_notification,
                  other_user_id: other_user_id_notification,
                  action_id,
                  action,
                };
                var notification_arr = await new Promise((resolve) => {
                  getNotificationArrSingle(
                    user_id_notification,
                    other_user_id_notification,
                    action,
                    action_id,
                    title,
                    title,
                    title,
                    title,
                    title,
                    message,
                    message,
                    message,
                    message,
                    message,
                    action_data,
                    (result) => resolve(result)
                  );
                });
                if (notification_arr && notification_arr.length !== 0) {
                  await oneSignalNotificationSendCall([notification_arr]);
                }
              };
              const messageForUser = `Your booking at ${destinationEnglish} is scheduled. Don't forget to bring your essentials!`;
              const messageForOwner = `${username} booked a trip to ${destinationEnglish}!`;

              Promise.all([
                sendNotification1(
                  owner_id,
                  user_id,
                  "Trip Booking",
                  messageForUser
                ),
                sendNotification(
                  user_id,
                  owner_id,
                  "Trip Booking",
                  messageForOwner
                ),
              ])
                .then(() => {

                  const slotArr = slot_ids.split(",").map(id => Number(id.trim()))

                  // if (slotArr.length > 0) {
                  //   for (const slot_id of slotArr) {
                  //     let insertSql = `INSERT INTO trip_booking_slots_master (trip_id, slot_id, date, trip_booking_id, createtime, updatetime) VALUES (?, ?, ?, ?, ?, ?)`
                  //     let values = [trip_id, slot_id, booking_date, trip_booking_id, createtime, createtime]
                  //     connection.query(insertSql, values, (err, result) => {
                  //       if (err) {
                  //         return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
                  //       }
                  //       if (result.affectedRows > 0) {
                  //         return response.status(200).json({
                  //           success: true,
                  //           msg: languageMessage.bookingAddedsuccessfully,
                  //           transaction_id: transaction_id,
                  //         });
                  //       }
                  //     })
                  //   }
                  // } else {
                  //   return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: "slot_ids" });
                  // }

                  if (slotArr.length > 0) {
                    const insertPromises = slotArr.map((slot_id) => {
                      return new Promise((resolve, reject) => {
                        const insertSql = `
        INSERT INTO trip_booking_slots_master 
        (trip_id, slot_id, date, trip_booking_id, createtime, updatetime)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
                        const values = [trip_id, slot_id, booking_date, trip_booking_id, newTime, newTime];
                        connection.query(insertSql, values, (err, result) => {
                          if (err) reject(err);
                          else resolve(result);
                        });
                      });
                    });

                    Promise.all(insertPromises)
                      .then(() => {
                        return response.status(200).json({
                          success: true,
                          msg: languageMessage.bookingAddedsuccessfully,
                          transaction_id: transaction_id,
                        });
                      })
                      .catch((err) => {
                        return response.status(200).json({
                          success: false,
                          msg: languageMessage.internalServerError,
                          error: err.message,
                        });
                      });
                  } else {
                    return response.status(200).json({
                      success: false,
                      msg: languageMessage.msg_empty_param,
                      key: "slot_ids",
                    });
                  }


                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.bookingAddedsuccessfully,
                    transaction_id: transaction_id,
                  });
                })
                .catch((err) => {
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.bookingAddedsuccessfully,
                    transaction_id: transaction_id,
                  });
                });
            }
          });
        }
        // if (resultTrip.length > 0) {
        //   return response
        //     .status(200)
        //     .json({ success: false, msg: languageMessage.bookingAlredyExists });
        // }
      }
    );
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};

//function to fetch total count of tickets 
const getTicketCount = async (trip_id, date, slot_ids = null) => {
  return new Promise((resolve, reject) => {
    let ticketSql = `
      SELECT SUM(tbm.ticket_count) AS booked_tickets
      FROM trip_booking_master tbm
      JOIN trip_booking_slots_master tbsm ON tbm.trip_booking_id = tbsm.trip_booking_id
      WHERE tbm.trip_id = ? AND tbsm.date = ? AND tbm.delete_flag = 0
    `;
    let params = [trip_id, date];

    if (slot_ids && slot_ids.length > 0) {
      const placeholders = slot_ids.map(() => '?').join(',');
      ticketSql += ` AND tbsm.slot_id IN (${placeholders})`;
      params.push(...slot_ids);
    }

    connection.query(ticketSql, params, (err, res) => {
      if (err) return reject(err);
      resolve(res[0].booked_tickets || 0);
    });
  });
};

const checkAvailableTickets = async (request, response) => {
  try {
    const { trip_id, slot_ids, booking_date, ticket_count } = request.query;

    // ✅ Validation
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }
    if (!slot_ids) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "slot_ids",
      });
    }
    if (!booking_date) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "booking_date",
      });
    }
    if (!ticket_count) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "ticket_count",
      });
    }

    // ✅ Convert slot_ids string to array
    const slotArr = slot_ids.split(",").map(id => Number(id.trim()));

    // ✅ Get trip info (to know max_people)
    const CheckTrip = await new Promise((resolve, reject) => {
      const sql = `SELECT trip_id, max_people FROM trip_master WHERE trip_id = ? AND delete_flag = 0`;
      connection.query(sql, [trip_id], (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    if (CheckTrip.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "trip",
      });
    }

    const max_people = CheckTrip[0].max_people;

    // ✅ Get already booked tickets
    const bookedCount = await getTicketCount(trip_id, booking_date, slotArr);
    const available_count = max_people - bookedCount;

    // ✅ Apply same logic as in booking
    if (available_count <= 0) {
      return response.status(200).json({
        success: false,
        msg: [
          "No tickets available for the selected slot(s)",
          "No tickets available for the selected slot(s)",
        ],
        available_count: 0
      });
    }

    if (ticket_count > available_count) {
      return response.status(200).json({
        success: false,
        msg: [
          `Only ${available_count} tickets are available for the selected slot(s)`,
          `Only ${available_count} tickets are available for the selected slot(s)`,
        ],
        available_count
      });
    }

    // ✅ If available
    return response.status(200).json({
      success: true,
      msg: [
        "Tickets are available for the selected slot(s)",
        "Tickets are available for the selected slot(s)"
      ],
      available_count
    });

  } catch (error) {
    console.error("Error in checkAvailableTickets:", error);
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};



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
        AND sm.delete_flag = 0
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

const getBookedSlotsByBookingId = async (trip_booking_id) => {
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
        tbsm.trip_booking_id = ? 
        AND tbsm.delete_flag = 0 
    `;

    connection.query(slotSql, [trip_booking_id], (err, slotRes) => {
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

//check booking availability 
const checkAvailableSlots = async (request, response) => {
  const { trip_id, date, slot_ids, ticket_count } = request.query;

  try {
    if (!trip_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });

    if (!date)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "date",
      });

    if (!slot_ids)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "slot_ids",
      });

    if (!ticket_count)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "ticket_count",
      });

    const CheckTrip = await new Promise((resolve, reject) => {
      const query = `SELECT trip_id, max_people FROM trip_master WHERE trip_id = ? AND delete_flag = 0`;
      connection.query(query, [trip_id], (err, result) =>
        err ? reject(err) : resolve(result)
      );
    });

    if (CheckTrip.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Trip not found", "لم يتم العثور على الرحلة"],
      });
    }

    const max_people = CheckTrip[0].max_people;
    const slotArr = slot_ids.split(",").map((id) => Number(id.trim()));

    let unavailableSlots = [];
    let availableSlots = [];

    for (const slot_id of slotArr) {
      // Fetch slot details (start_time)
      const slotDetails = await new Promise((resolve, reject) => {
        const sql = `SELECT slot_id, start_time, end_time FROM slot_master WHERE slot_id = ? AND trip_id = ? AND delete_flag = 0`;
        connection.query(sql, [slot_id, trip_id], (err, res) =>
          err ? reject(err) : resolve(res)
        );
      });

      if (slotDetails.length === 0) continue;

      const slot = slotDetails[0];
      const bookedCount = await new Promise((resolve, reject) => {
        const sql = `
          SELECT SUM(tbm.ticket_count) AS booked_tickets
          FROM trip_booking_master tbm
          JOIN trip_booking_slots_master tbsm 
              ON tbm.trip_booking_id = tbsm.trip_booking_id
          WHERE tbm.trip_id = ? AND tbsm.date = ? 
            AND tbsm.slot_id = ? AND tbm.delete_flag = 0
        `;
        connection.query(sql, [trip_id, date, slot_id], (err, res) => {
          if (err) return reject(err);
          resolve(res[0].booked_tickets || 0);
        });
      });

      const availableTickets = Math.max(max_people - bookedCount, 0);
      const formattedStart = moment(slot.start_time, "HH:mm:ss").format("hh:mm A");

      if (availableTickets <= 0) {
        unavailableSlots.push({
          slot_id,
          start_time: formattedStart,
          msg: `No tickets available for the slot starting at ${formattedStart}`,
        });
      } else if (ticket_count > availableTickets) {
        unavailableSlots.push({
          slot_id,
          start_time: formattedStart,
          msg: `Only ${availableTickets} tickets are available for the slot starting at ${formattedStart}`,
        });
      } else {
        availableSlots.push({
          slot_id,
          start_time: formattedStart,
          availableTickets,
        });
      }
    }

    if (unavailableSlots.length > 0) {
      return response.status(200).json({
        success: false,
        msg: unavailableSlots.map((s) => s.msg),
        unavailable_slots: unavailableSlots,
      });
    }

    return response.status(200).json({
      success: true,
      msg: [
        "All selected slots are available for booking",
        "جميع الفترات الزمنية المحددة متاحة للحجز",
      ],
      available_slots: availableSlots,
    });
  } catch (error) {
    console.error("Error in checkAvailableSlots:", error);
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};


const fetchMyBookings = async (request, response) => {
  const { user_id, trip_type_id } = request.query;

  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_flag: 0,
      });
    }

    const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?";
    connection.query(
      deleteChat,
      [user_id],
      async (deleteError, deleteResult) => {
        if (deleteError) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: deleteError.message,
          });
        }

        // Build dynamic query
        let fetchQuery = `SELECT trip_booking_id, trip_status, trip_id, date, hours, booking_time FROM trip_booking_master WHERE user_id = ? AND delete_flag = 0 AND cancle_status = 0 AND trip_status != 2`;
        const queryParams = [user_id];

        // if (trip_type_id) {
        //     fetchQuery += ` AND trip_type_id = ?`;
        //     queryParams.push(trip_type_id);
        // }

        if (trip_type_id) {
          fetchQuery += ` AND FIND_IN_SET(?, trip_type_id)`;
          queryParams.push(trip_type_id);
        }

        fetchQuery += ` ORDER BY trip_booking_id DESC`;

        const fetchBookedTrip = await new Promise((resolve, reject) => {
          connection.query(fetchQuery, queryParams, (err, res) => {
            if (err) reject(err);
            else resolve(res);
          });
        });

        if (fetchBookedTrip.length === 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.msgDataNotFound,
            trip_arr: "NA",
          });
        }



        const trip_arr = [];

        for (const data of fetchBookedTrip) {
          const tripDetails = await new Promise((resolve, reject) => {
            const tripQuery = `
                    SELECT tm.trip_id, tm.trip_date, tm.dates, tm.trip_image, tm.trip_name_french, tm.trip_name_italian, 
                           tm.trip_name_korean, tm.max_people, tm.price_per_hour,
                           bm.boat_name_english, bm.boat_name_arabic, tm.advertisement_type,
                           dm.destination_english, dm.destination_arabic 
                    FROM trip_master tm 
                    JOIN boat_master bm ON tm.boat_id = bm.boat_id 
                    LEFT JOIN destination_master dm ON tm.destination_id = dm.destination_id 
                    WHERE tm.delete_flag = 0 AND tm.trip_id = ?`;
            connection.query(tripQuery, [data.trip_id], (err1, res1) => {
              if (err1) return reject(err1);
              if (res1.length > 0) resolve(res1[0]);
              else resolve(null);
            });
          });

          if (tripDetails) {

            const slotArr = await getBookedSlots(data.trip_id);

            trip_arr.push({
              trip_booking_id: data.trip_booking_id,
              trip_id: data.trip_id,
              boat_name_english: [
                tripDetails.boat_name_english || "NA",
                tripDetails.boat_name_arabic || "NA",
              ],
              destination_english: [
                tripDetails.destination_english || "NA",
                tripDetails.destination_arabic || "NA",
              ],
              time: slotArr.length > 0 ? slotArr[0].start_time : moment(data.booking_time, "HH:mm:ss").format("hh:mm A"),
              hour: data.hours,
              advertisement_type: tripDetails.advertisement_type,
              booking_date: data.date
                ? moment(data.date).format("MMM DD, YYYY")
                : "NA",
              month: data.date ? moment(data.date).format("MMM") : "NA",
              date: data.date ? moment(data.date).format("DD") : "NA",
              year: data.date ? moment(data.date).format("YYYY") : "NA",
              status: data.trip_status,
              status_label: "0 = Upcoming, 1 = ongoing, 2 = completed",
              slots: slotArr.length > 0 ? slotArr : "NA",
            });
          }
        }

        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          trip_arr: trip_arr.length > 0 ? trip_arr : "NA",
        });
      }
    );
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
      key: "2",
    });
  }
};

async function getCompleteStatus(date, hours, booking_time) {
  let currentDate = moment().format("DD-MM-YYYY");
  let bookingDateTime = moment(
    `${date} ${booking_time}`,
    "DD-MM-YYYY HH:mm:ss"
  );
  if (moment(currentDate, "DD-MM-YYYY").isBefore(bookingDateTime, "day")) {
    return 0;
  }
  let startTime = bookingDateTime;
  let endTime = bookingDateTime.clone().add(hours, "hours");
  let currentTime = moment();
  if (currentTime.isBefore(startTime)) {
    return 0;
  } else if (
    currentTime.isSameOrAfter(startTime) &&
    currentTime.isBefore(endTime)
  ) {
    return 1;
  } else {
    return 2;
  }
}
// fetch all FAQs
const getFaq = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    var sqlCheck =
      "SELECT user_id , active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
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
      const fetchDetails =
        "SELECT `faq_id`, `question`, `answer`, `faq_question_english`, `faq_question_arabic`, `faq_question_french`, `faq_question_italian`, `faq_question_korean`, `faq_answer_english`, `faq_answer_arabic`, `faq_answer_french`, `faq_answer_italian`, `faq_answer_korean`, `delete_flag`, `createtime`, `updatetime`, `mysqltime` FROM `faq_master` WHERE delete_flag = 0";
      connection.query(fetchDetails, async (err1, res1) => {
        if (err1) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err1.message,
          });
        }
        if (res1.length == 0) {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.msgDataNotFound });
        }
        let faq_array = [];
        if (res1.length > 0) {
          for (let data of res1) {
            faq_array.push({
              faq_id: data.faq_id,
              question: data.question,
              answer: data.answer,
              faq_question_english: [
                data.faq_question_english,
                data.faq_question_arabic,
                data.faq_question_french,
                data.faq_question_italian,
                data.faq_question_korean,
              ],
              faq_answer_english: [
                data.faq_answer_english,
                data.faq_answer_arabic,
                data.faq_answer_french,
                data.faq_answer_italian,
                data.faq_answer_korean,
              ],
              status: false,
            });
          }
          return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            faq_array: faq_array,
          });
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
// add favourite
// const addFavourite = async (request, response) => {
//   const { user_id, trip_id, entity_type } = request.body;
//   try {
//     if (!user_id) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "user_id",
//       });
//     }
//     if (!entity_type) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "entity_type - must be 0 and 1",
//       });
//     }
//     if (!trip_id) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "trip_id",
//       });
//     }
//     const CheckUser = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
//       connection.query(query, [user_id], (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });
//     if (CheckUser.length === 0) {
//       return response
//         .status(200)
//         .json({ success: false, msg: languageMessage.msgUserNotFound });
//     }
//     if (CheckUser[0].active_flag === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.accountdeactivated,
//         active_status: 0,
//       });
//     }
//     const CheckTrip = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
//       connection.query(query, [trip_id], (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       });
//     });
//     if (CheckTrip.length === 0) {
//       return response
//         .status(200)
//         .json({ success: false, msg: languageMessage.msgDataNotFound });
//     }
//     var sqlSelectFav =
//       "SELECT user_id from favourite_master WHERE user_id = ? AND trip_id = ? AND delete_flag = 0";
//     connection.query(
//       sqlSelectFav,
//       [user_id, trip_id],
//       async (Err, favResult) => {
//         if (Err) {
//           return response.status(200).json({
//             success: false,
//             msg: languageMessage.internalServerError,
//             error: error.message,
//             key: "2",
//           });
//         }
//         if (favResult.length > 0) {
//           const deleteFavourite = await new Promise((resolve, reject) => {
//             let deletefavourite =
//               "DELETE FROM favourite_master WHERE trip_id = ? AND user_id = ? AND delete_flag = 0";
//             connection.query(
//               deletefavourite,
//               [trip_id, user_id],
//               async (err, res) => {
//                 if (err) {
//                   reject(err);
//                 } else {
//                   resolve(res);
//                 }
//               }
//             );
//           });
//           if (deleteFavourite.affectedRows == 0) {
//             return response.status(200).json({
//               success: false,
//               msg: languageMessage.internalServerError,
//               key: "affectedRows",
//             });
//           }
//           return response.status(200).json({
//             success: true,
//             msg: languageMessage.unfavouriteSuccessfully,
//             favourite_status: 0,
//           });
//         } else {
//           const AddFavourite = await new Promise((resolve, reject) => {
//             let addfavourite =
//               "INSERT INTO favourite_master(trip_id , user_id , entity_type, createtime , updatetime) VALUES (?,?,?,NOW(),NOW())";
//             connection.query(
//               addfavourite,
//               [trip_id, user_id, entity_type],
//               async (err, res) => {
//                 if (err) {
//                   reject(err);
//                 } else {
//                   resolve(res);
//                 }
//               }
//             );
//           });
//           if (AddFavourite.affectedRows == 0) {
//             return response.status(200).json({
//               success: false,
//               msg: languageMessage.internalServerError,
//               key: "affectedRows",
//             });
//           }
//           return response.status(200).json({
//             success: true,
//             msg: languageMessage.favouriteSuccessfully,
//             favourite_status: 1,
//           });
//         }
//       }
//     );
//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//       key: "2",
//     });
//   }
// }

const addFavourite = async (request, response) => {
  const { user_id, trip_id, entity_type } = request.body;

  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (entity_type === undefined || entity_type === null) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "entity_type (0 = boat, 1 = property)",
      });
    }

    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }

    /* ---------- CHECK USER ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    /* ---------- CHECK ENTITY (IMPORTANT FIX) ---------- */

    let checkQuery = "";
    let checkValue = trip_id;

    if (entity_type == 0) {
      // BOAT
      checkQuery = `
        SELECT trip_id 
        FROM trip_master 
        WHERE trip_id = ? AND delete_flag = 0
      `;
    } else if (entity_type == 1) {
      // PROPERTY
      checkQuery = `
        SELECT property_ad_id 
        FROM property_advertisement_master 
        WHERE property_ad_id = ? AND delete_flag = 0
      `;
    } else {
      return response.status(200).json({
        success: false,
        msg: "Invalid entity_type",
      });
    }

    const CheckEntity = await new Promise((resolve, reject) => {
      connection.query(checkQuery, [checkValue], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckEntity.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
      });
    }

    /* ---------- CHECK EXISTING FAV (IMPORTANT FIX: entity_type added) ---------- */

    const sqlSelectFav = `
      SELECT favourite_id 
      FROM favourite_master 
      WHERE user_id = ? 
      AND trip_id = ? 
      AND entity_type = ?
      AND delete_flag = 0
    `;

    connection.query(
      sqlSelectFav,
      [user_id, trip_id, entity_type],
      async (Err, favResult) => {

        if (Err) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: Err.message,
          });
        }

        /* ---------- UNFAVOURITE ---------- */

        if (favResult.length > 0) {

          const deleteFavourite = await new Promise((resolve, reject) => {
            let deleteQuery = `
              DELETE FROM favourite_master 
              WHERE trip_id = ? 
              AND user_id = ? 
              AND entity_type = ?
              AND delete_flag = 0
            `;

            connection.query(
              deleteQuery,
              [trip_id, user_id, entity_type],
              (err, res) => {
                if (err) reject(err);
                else resolve(res);
              }
            );
          });

          return response.status(200).json({
            success: true,
            msg: languageMessage.unfavouriteSuccessfully,
            favourite_status: 0,
          });

        } else {

          /* ---------- ADD FAVOURITE ---------- */

          const AddFavourite = await new Promise((resolve, reject) => {
            let addQuery = `
              INSERT INTO favourite_master
              (trip_id, user_id, entity_type, createtime, updatetime)
              VALUES (?, ?, ?, NOW(), NOW())
            `;

            connection.query(
              addQuery,
              [trip_id, user_id, entity_type],
              (err, res) => {
                if (err) reject(err);
                else resolve(res);
              }
            );
          });

          return response.status(200).json({
            success: true,
            msg: languageMessage.favouriteSuccessfully,
            favourite_status: 1,
          });
        }
      }
    );

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}



const myFavourite = async (request, response) => {
  const { user_id, entity_type } = request.query;

  try {

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (entity_type === undefined || !entity_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "entity_type",
      });
    }

    /* ---------- USER CHECK ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";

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
        active_status: 0,
      });
    }

    /* ---------- DELETE CHAT ---------- */

    const deleteChat = "DELETE FROM chat_status_master WHERE user_id = ?";

    connection.query(deleteChat, [user_id], async (deleteError) => {

      if (deleteError) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: deleteError.message,
        });
      }

      /* =====================================================
         BOAT FAVOURITES (entity_type = 0)
      ===================================================== */

      if (entity_type == 0) {

        const FetchFavourite = await new Promise((resolve, reject) => {

          const query =
            "SELECT trip_id FROM favourite_master WHERE user_id = ? AND delete_flag = 0 AND entity_type = 0";

          connection.query(query, [user_id], (error, result) => {
            if (error) reject(error);
            else resolve(result);
          });

        });

        if (FetchFavourite.length === 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.msgDataNotFound,
            favourite_arr: [],
          });
        }

        let favourite_arr = [];

        for (let data of FetchFavourite) {

          const tripDetails = await new Promise((resolve, reject) => {

            let fetchTrips = `
              SELECT tm.trip_id, tm.trip_date, tm.dates, tm.trip_image, tm.advertisement_type,
              tm.trip_name_english, tm.trip_name_arabic, tm.trip_name_french, tm.trip_name_italian, tm.trip_name_korean, 
              tm.max_people, tm.price_per_hour, tm.discount, tm.coupon_discount, 
              cc.city_name, cc.city_name_arabic,

              bm.boat_name_english, bm.boat_name_arabic, bm.boat_name_french, bm.boat_name_italian, bm.boat_name_korean, 

              dm.destination_english, dm.destination_arabic, dm.destination_french, dm.destination_italian, dm.destination_korean 

              FROM trip_master tm 

              JOIN boat_master bm ON tm.boat_id = bm.boat_id 
              JOIN destination_master dm ON tm.destination_id = dm.destination_id
              JOIN city_master cc ON cc.city_id = tm.city_id

              WHERE tm.delete_flag = 0 AND tm.trip_id = ?
            `;

            connection.query(fetchTrips, [data.trip_id], (err, result) => {
              if (err) reject(err);
              else resolve(result);
            });

          });

          if (tripDetails.length > 0) {

            const rating = await getTripAverageAndTotalRating(data.trip_id);

            favourite_arr.push({
              trip_id: tripDetails[0].trip_id,
              trip_image: tripDetails[0].trip_image,
              advertisement_type: tripDetails[0].advertisement_type,
              discount: tripDetails[0].discount,
              coupon_discount: tripDetails[0].coupon_discount,

              city_name: [
                tripDetails[0].city_name,
                tripDetails[0].city_name_arabic
              ],

              favourite_status: await getFavouriteStatus(
                user_id,
                tripDetails[0].trip_id
              ),

              favourite_status_label: "0 for not favourite, 1 for favourite",

              trip_name_english: [
                tripDetails[0].trip_name_english,
                tripDetails[0].trip_name_arabic,
                tripDetails[0].trip_name_french,
                tripDetails[0].trip_name_italian,
                tripDetails[0].trip_name_korean
              ],

              price_per_hour: tripDetails[0].price_per_hour,
              max_people: tripDetails[0].max_people,

              boat_name_english: [
                tripDetails[0].boat_name_english,
                tripDetails[0].boat_name_arabic,
                tripDetails[0].boat_name_french,
                tripDetails[0].boat_name_italian,
                tripDetails[0].boat_name_korean
              ],

              destination_english: [
                tripDetails[0].destination_english,
                tripDetails[0].destination_arabic,
                tripDetails[0].destination_french,
                tripDetails[0].destination_italian,
                tripDetails[0].destination_korean
              ],

              total_rating: rating
            });

          }

        }

        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          favourite_arr
        });

      }

      /* =====================================================
         PROPERTY FAVOURITES (entity_type = 1)
      ===================================================== */

      if (entity_type == 1) {

        const FetchFavourite = await new Promise((resolve, reject) => {

          const query =
            "SELECT trip_id FROM favourite_master WHERE user_id = ? AND delete_flag = 0 AND entity_type = 1";

          connection.query(query, [user_id], (error, result) => {
            if (error) reject(error);
            else resolve(result);
          });

        });

        if (FetchFavourite.length === 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.msgDataNotFound,
            favourite_arr: [],
          });
        }

        let favourite_arr = [];

      for (let data of FetchFavourite) {

  const propertyDetails = await new Promise((resolve, reject) => {

    let sql = `
      SELECT 
        pam.property_ad_id,
        pam.address,
        pam.max_adult,
        pam.max_child,
        pam.coupon_code,
        pam.discount_percentage,
        pam.coupon_discount,

        prm.property_name_english,
        prm.property_name_arabic,

        pt.property_type_name,
        pt.property_type_name_arabic,
        pt.vector_image,
          pt.property_type_image,

        co.country_name,
        co.country_name_arabic,

        c.city_name,
        c.city_name_arabic,

        pim.image_path,
        pim.is_cover,

        pam.one_day_price,
        pam.one_day_active,
        pam.weekday_price,
        pam.weekday_active,
        pam.weekend_price,
        pam.weekend_active,
        pam.full_week_price,
        pam.full_week_active

      FROM property_advertisement_master pam

      LEFT JOIN property_master prm
      ON prm.property_id = pam.property_id

      LEFT JOIN property_type_master pt
      ON pt.property_type_id = prm.property_type

      LEFT JOIN country_master co
      ON co.country_id = pam.country_id

      LEFT JOIN city_master c
      ON c.city_id = pam.city_id

      LEFT JOIN property_image_master pim
      ON pim.property_ad_id = pam.property_ad_id
      AND pim.is_cover = 1

      WHERE pam.delete_flag = 0
      AND pam.property_ad_id = ?
    `;

    connection.query(sql, [data.trip_id], (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });

  });

  if (propertyDetails.length > 0) {

    let row = propertyDetails[0];

    /* ✅ ADD THIS RATING BLOCK */
    const rating = await new Promise((resolve, reject) => {
      const ratingSql = `
        SELECT 
          ROUND(AVG(total_rating),1) AS avg_rating
        FROM rating_review_master
        WHERE trip_id = ?
        AND entity_type = 1
        AND delete_flag = 0
      `;
      connection.query(ratingSql, [row.property_ad_id], (err, res) => {
        if (err) reject(err);
        else resolve(res[0]?.avg_rating || 0);
      });
    });

    let priceOptions = [];

    if (row.one_day_active == 1 && row.one_day_price > 0)
      priceOptions.push(row.one_day_price);

    if (row.weekday_active == 1 && row.weekday_price > 0)
      priceOptions.push(row.weekday_price);

    if (row.weekend_active == 1 && row.weekend_price > 0)
      priceOptions.push(row.weekend_price);

    if (row.full_week_active == 1 && row.full_week_price > 0)
      priceOptions.push(row.full_week_price);

    let starting_price = priceOptions.length
      ? Math.min(...priceOptions)
      : 0;

    favourite_arr.push({

      property_ad_id: row.property_ad_id,

      property_name_english: [
        row.property_name_english,
        row.property_name_arabic
      ],

      property_type_name: [
        row.property_type_name,
        row.property_type_name_arabic
      ],
      vector_image: row.vector_image,
        property_type_image: row.property_type_image,

      country_name: [
        row.country_name,
        row.country_name_arabic
      ],

      city_name: [
        row.city_name,
        row.city_name_arabic
      ],

      image_path: row.image_path,

      max_adult: row.max_adult,
      max_child: row.max_child,
      coupon_code: row.coupon_code,
      coupon_discount: row.coupon_discount,
      discount_percentage: row.discount_percentage,

      address: row.address,

      starting_price,

      favourite_status: 1,

      favourite_status_label: "0 for not favourite, 1 for favourite",

      /* ✅ ADD THIS */
      rating: rating

    });

  }

}

        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          favourite_arr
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
}


//Get all notification
const getAllNotifications = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    const checkUser =
      "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag= 0";
    connection.query(checkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (res.length == 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (res.active_flag == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
    });
    const fetchDetails =
      "SELECT notification_message_id, title,title_2,title_3,title_4, title_5, message,message_2,message_3,message_4, message_5 , createtime FROM user_notification_message WHERE other_user_id = ? AND delete_flag = 0";
    connection.query(fetchDetails, [user_id], async (err1, res1) => {
      if (err1) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err1.message,
        });
      }
      if (res1.length === 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.NoNotifications,
          notifications_array: [],
        });
      }
      let notifications_array = [];
      let data = res1[0];
      const formattedTime = moment(data.createtime, "HH:mm").format("hh:mm A");
      if (res1.length > 0) {
        for (let data of res1) {
          notifications_array.push({
            user_id: user_id,
            notification_message_id: data.notification_message_id,
            title: [
              data.title,
              data.title_2,
              data.title_3,
              data.title_4,
              data.title_5,
            ],
            message: [
              data.message,
              data.message_2,
              data.message_3,
              data.message_4,
              data.message_5,
            ],
            date: moment(data.createtime).format("MMM DD,YYYY"),
            time: formattedTime,
          });
        }
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          notifications_array: notifications_array,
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
//Delete Single Notifications
const deleteSingleNotification = async (request, response) => {
  const { user_id, notification_message_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!notification_message_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "notification_message_id",
      });
    }
    const checkUser =
      "SELECT active_flag , user_id FROM user_master WHERE  user_id = ? AND delete_flag = 0";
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
      if (res.active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      const checkNotification =
        "SELECT other_user_id ,  notification_message_id FROM user_notification_message WHERE  other_user_id  = ? AND notification_message_id = ? AND delete_flag = 0";
      connection.query(
        checkNotification,
        [user_id, notification_message_id],
        async (err1, res1) => {
          if (err1) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err1.message,
            });
          }
          if (res1.length == 0) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.msgDataNotFound,
              key: "notification",
            });
          }
          if (res1.length > 0) {
            const deleteQuery =
              "UPDATE  user_notification_message SET delete_flag = 1 WHERE other_user_id  = ? AND notification_message_id = ? ";
            connection.query(
              deleteQuery,
              [user_id, notification_message_id],
              async (err2, res2) => {
                if (err2) {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: err2.message,
                  });
                }
                if (res2.affectedRows > 0) {
                  return response.status(200).json({
                    success: true,
                    msg: languageMessage.DeleteNotification,
                  });
                }
              }
            );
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
//clear all notification
const clearAllNotifications = async (request, response) => {
  const { user_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    const checkUser =
      "SELECT active_flag , user_id FROM user_master WHERE  user_id = ? AND delete_flag = 0";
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
      if (res.active_flag === 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });
      }
      const checkNotification =
        "SELECT other_user_id , notification_message_id FROM user_notification_message WHERE  other_user_id  = ?  AND delete_flag = 0";
      connection.query(checkNotification, [user_id], async (err1, res1) => {
        if (err1) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err1.message,
          });
        }
        if (res1.length == 0) {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.NoNotifications });
        }
        if (res1.length > 0) {
          const deleteQuery =
            "UPDATE  user_notification_message SET delete_flag = 1, updatetime = ? WHERE other_user_id  = ? ";
          connection.query(
            deleteQuery,
            [updatetime, user_id],
            async (err2, res2) => {
              if (err2) {
                return response.status(200).json({
                  success: false,
                  msg: languageMessage.internalServerError,
                  error: err2.message,
                });
              }
              if (res2.affectedRows > 0) {
                return response.status(200).json({
                  success: true,
                  msg: languageMessage.DeleteAllNotification,
                });
              }
            }
          );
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

// const getAllDestination = async (request, response) => {
//     const { user_id, activity_id } = request.query;
//     if (!user_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'user_id' });
//     if (!activity_id) return response.status(200).json({ success: false, msg: languageMessage.msg_empty_param, key: 'activity_id' });
//     try {
//         const checkUser = 'SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0';
//         connection.query(checkUser, [user_id], async (err, res) => {
//             if (err) {
//                 return response.status(200).json({ success: false, msg: languageMessage.internalServerError, error: err.message });
//             }
//             if (res.length === 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.msgUserNotFound });
//             }
//             if (res[0].active_flag === 0) {
//                 return response.status(200).json({ success: false, msg: languageMessage.accountdeactivated, active_status: 0 });
//             }
//             const destination_arr = await getAllDestinationsByActivity(activity_id);
//             return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, destination_arr: destination_arr })
//         });
//     } catch (err) {
//         return response.status(200).json({ success: true, msg: languageMessage.internalServerError })
//     }
// }

// async function getAllDestinationsByActivity(activity_id) {
//     return new Promise((resolve, reject) => {
//         const sqlSelect = `SELECT dm.destination_id,dm.destination_image,dm.destination_english,dm.destination_arabic FROM destination_master dm JOIN destination_activity_master dam ON dm.destination_id = dam.destination_id JOIN trip_type_master am ON dam.activity_id = am.trip_type_id WHERE dm.delete_flag = 0 AND dam.delete_flag = 0 AND am.delete_flag = 0 AND dam.activity_id = ? order by dm.destination_id desc`;

//         connection.query(sqlSelect, [activity_id], async (error, result) => {
//             if (error) {
//                 return reject(error.message);
//             }

//             if (result.length === 0) {
//                 return resolve("NA");
//             }

//             const destination_arr = [];
//             for (const data of result) {
//                 const avgRating = await getDestinationAvgRating(data.destination_id);
//                 destination_arr.push({
//                     destination_id: data.destination_id,
//                     destination_image: data.destination_image,
//                     destination_english: [data.destination_english, data.destination_arabic],
//                     rating: avgRating
//                 });
//             }

//             resolve(destination_arr);
//         });
//     });
// }

const getAllDestination = async (request, response) => {
  const { user_id, activity_id } = request.query;

  if (!user_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "user_id",
    });
  if (!activity_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "activity_id",
    });

  try {
    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      //   if (res.length === 0) {
      //     return response
      //       .status(200)
      //       .json({ success: false, msg: languageMessage.msgUserNotFound });
      //   }
      //   if (res[0].active_flag === 0) {
      //     return response.status(200).json({
      //       success: false,
      //       msg: languageMessage.accountdeactivated,
      //       active_status: 0,
      //     });
      //   }

      const destination_arr = await getAllDestinationsByActivity(activity_id);
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        destination_arr,
      });
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: err.message,
    });
  }
};

async function getAllDestinationsByActivity(activity_id) {
  return new Promise((resolve, reject) => {
    const query = `
            SELECT DISTINCT 
                dm.destination_id, 
                dm.destination_image, 
                dm.destination_english, 
                dm.destination_arabic 
            FROM destination_master dm
            INNER JOIN trip_master tm ON dm.destination_id = tm.destination_id
            WHERE 
                tm.delete_flag = 0 
                AND dm.delete_flag = 0 
                AND FIND_IN_SET(?, REPLACE(tm.trip_type_id, ' ', ''))
            ORDER BY dm.destination_id DESC
        `;

    connection.query(query, [activity_id], async (err, result) => {
      if (err) return reject(err.message);
      if (!result || result.length === 0) return resolve("NA");

      const destination_arr = [];
      for (const row of result) {
        const rating = await getDestinationAvgRating(row.destination_id);
        destination_arr.push({
          destination_id: row.destination_id,
          destination_image: row.destination_image,
          destination_english: [
            row.destination_english,
            row.destination_arabic,
          ],
          rating,
        });
      }
      resolve(destination_arr);
    });
  });
}

const getAllActivitiesByDestination = async (request, response) => {
  const { user_id, destination_id } = request.query;

  if (!user_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "user_id",
    });
  if (!destination_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "destination_id",
    });

  try {
    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      //   if (res.length === 0) {
      //     return response
      //       .status(200)
      //       .json({ success: false, msg: languageMessage.msgUserNotFound });
      //   }
      //   if (res[0].active_flag === 0) {
      //     return response.status(200).json({
      //       success: false,
      //       msg: languageMessage.accountdeactivated,
      //       active_status: 0,
      //     });
      //   }

      const activity_arr = await getActivitiesByDestination(destination_id);
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        activity_arr,
      });
    });
  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: err.message,
    });
  }
};

async function getActivitiesByDestination(destination_id) {
  return new Promise((resolve, reject) => {
    const query = `
            SELECT GROUP_CONCAT(DISTINCT TRIM(BOTH ' ' FROM tm.trip_type_id)) AS all_trip_types
            FROM trip_master tm
            WHERE tm.delete_flag = 0 AND tm.destination_id = ?
        `;

    connection.query(query, [destination_id], async (err, result) => {
      if (err) return reject(err.message);
      if (!result || result.length === 0 || !result[0].all_trip_types)
        return resolve("NA");

      // Flatten and deduplicate trip_type_ids
      const allIds = [
        ...new Set(result[0].all_trip_types.split(",").map((id) => id.trim())),
      ];

      if (allIds.length === 0) return resolve("NA");

      const placeholders = allIds.map(() => "?").join(",");

      const typeQuery = `
                SELECT trip_type_id, name_english, name_arabic, image, vector_image
                FROM trip_type_master
                WHERE delete_flag = 0 AND trip_type_id IN (${placeholders})
            `;

      connection.query(typeQuery, allIds, (err2, types) => {
        if (err2) return reject(err2.message);
        if (!types || types.length === 0) return resolve("NA");

        const activity_arr = types.map((row) => ({
          activity_id: row.trip_type_id,
          activity_name: [row.name_english, row.name_arabic],
          vector_image: row.vector_image,
          image: row.image,
        }));

        resolve(activity_arr);
      });
    });
  });
}

const getAllActivity = async (request, response) => {
  const { user_id, destination_id } = request.query;
  if (!user_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "user_id",
    });
  if (!destination_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "destination_id",
    });
  try {
    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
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
      const activity_arr = await getAllActivityByDestinations(destination_id);
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        activity_arr: activity_arr,
      });
    });
  } catch (err) {
    return response
      .status(200)
      .json({ success: true, msg: languageMessage.internalServerError });
  }
};

async function getAllActivityByDestinations(destination_id) {
  return new Promise((resolve, reject) => {
    const sqlSelect = `SELECT am.trip_type_id, am.image,am.name_english,am.name_arabic,dm.destination_id,dm.destination_image,dm.destination_english,dm.destination_arabic FROM destination_master dm JOIN destination_activity_master dam ON dm.destination_id = dam.destination_id JOIN trip_type_master am ON dam.activity_id = am.trip_type_id WHERE dm.delete_flag = 0 AND dam.delete_flag = 0 AND am.delete_flag = 0 AND dam.destination_id = ? order by am.trip_type_id desc`;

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

const getAddons = async (request, response) => {
  const { user_id } = request.query;
  if (!user_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "user_id",
    });
  try {
    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUser, [user_id], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      //   if (res.length === 0) {
      //     return response
      //       .status(200)
      //       .json({ success: false, msg: languageMessage.msgUserNotFound });
      //   }
      //   if (res[0].active_flag === 0) {
      //     return response.status(200).json({
      //       success: false,
      //       msg: languageMessage.accountdeactivated,
      //       active_status: 0,
      //     });
      //   }
      const sql = `SELECT ascm.addon_subcategory_id, ascm.addon_id, ascm.sub_category_name, ascm.sub_category_name_arabic, ascm.image, ascm.createtime, am.addon_name ,am.addon_name_arabic FROM addon_subcategory_master ascm JOIN addon_master am ON ascm.addon_id = am.addon_id WHERE ascm.delete_flag = 0 ORDER BY ascm.createtime DESC`;

      connection.query(sql, async (error, result) => {
        if (error) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: error.message,
          });
        }

        if (result.length <= 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.msgDataNotFound,
            addonCategoryArray: [],
          });
        }
        const addonMap = new Map();
        result.forEach((data) => {
          const addonId = data.addon_id;
          if (!addonMap.has(addonId)) {
            addonMap.set(addonId, {
              addon_id: addonId,
              addon_name: [data.addon_name, data.addon_name_arabic],
              subcategories: [],
            });
          }
          addonMap.get(addonId).subcategories.push({
            addon_subcategory_id: data.addon_subcategory_id,
            sub_category_name: [
              data.sub_category_name,
              data.sub_category_name_arabic,
            ],
            //   sub_category_name_arabic: data.sub_category_name_arabic,
            image: data.image,
            createtime: moment(data.createtime).format("DD-MMM-YYYY"),
          });
        });

        const addonCategoryArray = Array.from(addonMap.values());

        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          addonCategoryArray: addonCategoryArray,
        });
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
const getPickupPoint = async (request, response) => {
  const { destination_id, user_id } = request.query;
  try {
    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    if (!destination_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "destination_id",
      });
    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";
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
      var sqlSelect =
        "SELECT trip_id, pickup_point FROM trip_master WHERE delete_flag = 0 AND destination_id = ? GROUP by pickup_point";
      connection.query(sqlSelect, [destination_id], async (error, result) => {
        if (error) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err.message,
          });
        }
        var destination_arr = [];
        if (result.length <= 0) {
          return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            destination_arr: "NA",
          });
        } else {
          for (var data of result) {
            destination_arr.push({
              trip_id: data.trip_id,
              pickup_point: data.pickup_point,
            });
          }
          return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            destination_arr:
              destination_arr.length > 0 ? destination_arr : "NA",
          });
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
}

const addRating = async (request, response) => {
  const {
    user_id,
    trip_id,
    addon_arr,
    total_rating,
    review,
    owner_id,
    trip_booking_id,
    hospitality,
    captain,
    clean,
    time
  } = request.body;

  try {
    const rating_addon_arr = addon_arr ? JSON.parse(addon_arr) : [];

    // Basic validations
    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    if (!owner_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "owner_id",
      });
    if (!trip_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    if (!trip_booking_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_booking_id",
      });

    if (!captain || !hospitality || !time || !clean)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "rating keys - captain, hospitality, time, clean",
      })

    let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");

    const checkUserQuery =
      "SELECT active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUserQuery, [user_id], (err, results) => {
      if (err)
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      if (results.length === 0)
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      if (results[0].active_flag === 0)
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });

      const selectRatingQuery = `SELECT user_id, rating_review_id FROM rating_review_master WHERE user_id = ? AND trip_booking_id = ? AND owner_id = ? AND delete_flag = 0`;
      connection.query(
        selectRatingQuery,
        [user_id, trip_booking_id, owner_id],
        (err, resultsRating) => {
          if (err)
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err.message,
            });

          if (resultsRating.length > 0) {
            const rating_review_id = resultsRating[0].rating_review_id;

            const updateRatingQuery = `UPDATE rating_review_master SET total_rating = ?, hospitality = ?, captain = ?, time = ?, clean = ?, createtime = ?, review = ? WHERE rating_review_id = ? AND user_id = ? AND trip_booking_id = ? AND owner_id = ? AND delete_flag = 0`;
            connection.query(
              updateRatingQuery,
              [
                total_rating,
                hospitality,
                captain,
                time,
                clean,
                newTime,
                review,
                rating_review_id,
                user_id,
                trip_booking_id,
                owner_id,
              ],
              (error, updateResult) => {
                if (error)
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: error.message,
                  });

                if (updateResult.affectedRows > 0) {
                  const deleteOldAddonsQuery = `UPDATE addon_rating_master SET delete_flag = 1, updatetime = NOW() WHERE rating_review_id = ? AND delete_flag = 0`;
                  connection.query(
                    deleteOldAddonsQuery,
                    [rating_review_id],
                    (deleteErr) => {
                      if (deleteErr)
                        return response.status(200).json({
                          success: false,
                          msg: languageMessage.internalServerError,
                          error: deleteErr.message,
                        });

                      const insertPromises = rating_addon_arr.map((item) => {
                        return new Promise((resolve, reject) => {
                          const query = `INSERT INTO addon_rating_master (rating_review_id, addon_id,user_id, rating, createtime, updatetime,trip_booking_id) VALUES (?,?, ?, ?, NOW(), NOW(),?)`;
                          connection.query(
                            query,
                            [
                              rating_review_id,
                              item.addon_id,
                              user_id,
                              item.rating,
                              trip_booking_id,
                            ],
                            (insertErr) => {
                              if (insertErr) return reject(insertErr);
                              resolve({
                                addon_id: item.addon_id,
                                rating: item.rating,
                              });
                            }
                          );
                        });
                      });

                      Promise.all(insertPromises)
                        .then((results) => {
                          return response.status(200).json({
                            success: true,
                            msg: languageMessage.ratingSuccessfully,
                            data: results,
                          });
                        })
                        .catch((insertErr) => {
                          return response.status(200).json({
                            success: false,
                            msg: languageMessage.internalServerError,
                            error: insertErr.message,
                          });
                        });
                    }
                  );
                } else {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: "Failed to update rating.",
                  });
                }
              }
            );
          } else {
            // Insert new rating
            const insertRatingQuery = `INSERT INTO rating_review_master (user_id, trip_id, total_rating, owner_id, createtime, updatetime, review,trip_booking_id, hospitality, captain, time, clean) VALUES (?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?)`;
            connection.query(
              insertRatingQuery,
              [
                user_id,
                trip_id,
                total_rating,
                owner_id,
                newTime,
                newTime,
                review,
                trip_booking_id,
                hospitality,
                captain,
                time,
                clean
              ],
              (error, insertResult) => {
                if (error)
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: error.message,
                  });

                if (insertResult.affectedRows > 0) {
                  const rating_review_id = insertResult.insertId;

                  const insertPromises = rating_addon_arr.map((item) => {
                    return new Promise((resolve, reject) => {
                      const query = `INSERT INTO addon_rating_master (rating_review_id,user_id, addon_id, rating, createtime, updatetime,trip_booking_id) VALUES (?,?, ?, ?, NOW(), NOW(),?)`;
                      connection.query(
                        query,
                        [
                          rating_review_id,
                          user_id,
                          item.addon_id,
                          item.rating,
                          trip_booking_id,
                        ],
                        (insertErr) => {
                          if (insertErr) return reject(insertErr);
                          resolve({
                            addon_id: item.addon_id,
                            rating: item.rating,
                          });
                        }
                      );
                    });
                  });

                  Promise.all(insertPromises)
                    .then((results) => {
                      return response.status(200).json({
                        success: true,
                        msg: languageMessage.ratingSuccessfully,
                        data: results,
                      });
                    })
                    .catch((insertErr) => {
                      return response.status(200).json({
                        success: false,
                        msg: languageMessage.internalServerError,
                        error: insertErr.message,
                      });
                    });
                } else {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: "Failed to insert rating.",
                  });
                }
              }
            );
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
}


const addPropertyRating = async (request, response) => {

  const {
    user_id,
    property_ad_id,
    property_booking_id,
    owner_id,
    total_rating,
    clean,
    arrangements,
    review
  } = request.body;

  try {

    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });

    if (!owner_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "owner_id",
      });

    if (!property_ad_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_ad_id",
      });

    if (!property_booking_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_booking_id",
      });

    if (!total_rating || !clean || !arrangements)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "total_rating, clean, arrangements"
      });

    let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");

    /* ---------- USER CHECK ---------- */

    const checkUserQuery =
      "SELECT active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";

    connection.query(checkUserQuery, [user_id], (err, results) => {

      if (err)
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });

      if (results.length === 0)
        return response.status(200).json({
          success: false,
          msg: languageMessage.msgUserNotFound
        });

      if (results[0].active_flag === 0)
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_status: 0,
        });

      /* ---------- CHECK EXISTING RATING ---------- */

      const selectRatingQuery = `
        SELECT rating_review_id
        FROM rating_review_master
        WHERE user_id = ?
        AND trip_booking_id = ?
        AND owner_id = ?
        AND entity_type = 1
        AND delete_flag = 0
      `;

      connection.query(
        selectRatingQuery,
        [user_id, property_booking_id, owner_id],
        (err, resultsRating) => {

          if (err)
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err.message,
            });

          /* =====================================================
             UPDATE EXISTING RATING
          ===================================================== */

          if (resultsRating.length > 0) {

            const rating_review_id = resultsRating[0].rating_review_id;

            const updateRatingQuery = `
              UPDATE rating_review_master
              SET total_rating = ?,
                  clean = ?,
                  arrangements = ?, 
                  review = ?,
                  updatetime = ?
              WHERE rating_review_id = ?
              AND user_id = ?
              AND trip_booking_id = ?
              AND owner_id = ?
              AND entity_type = 1
              AND delete_flag = 0
            `;

            connection.query(
              updateRatingQuery,
              [
                total_rating,
                clean,
                arrangements,
                review,
                newTime,
                rating_review_id,
                user_id,
                property_booking_id,
                owner_id
              ],
              (error, updateResult) => {

                if (error)
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: error.message,
                  });

                return response.status(200).json({
                  success: true,
                  msg: languageMessage.ratingSuccessfully
                });

              }
            );

          }

          /* =====================================================
             INSERT NEW RATING
          ===================================================== */

          else {

            const insertRatingQuery = `
              INSERT INTO rating_review_master
              (
                user_id,
                trip_id,
                total_rating,
                owner_id,
                createtime,
                updatetime,
                review,
                trip_booking_id,
                clean,
                arrangements,
                entity_type
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            `;

            connection.query(
              insertRatingQuery,
              [
                user_id,
                property_ad_id, // stored in trip_id
                total_rating,
                owner_id,
                newTime,
                newTime,
                review,
                property_booking_id, // stored in trip_booking_id
                clean,
                arrangements
              ],
              (error, insertResult) => {

                if (error)
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: error.message,
                  });

                return response.status(200).json({
                  success: true,
                  msg: languageMessage.ratingSuccessfully
                });

              }
            );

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

}


const viewBookingDetails = async (request, response) => {
  const { user_id, trip_booking_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!trip_booking_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_booking_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1 ";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    const CheckTrip = await new Promise((resolve, reject) => {
      const check =
        "SELECT trip_booking_id FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0";
      connection.query(check, [trip_booking_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckTrip.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgDataNotFound });
    }

    const ViewTrip = await new Promise((resolve, reject) => {
      const tripQuery = `
                SELECT tbm.total_amount, tbm.trip_status,tbm.captain_fee, tbm.trip_type_id, tbm.addon_total_amount, tbm.cancle_status, tm.destination_id, tm.price_per_hour, tbm.hours_price,tbm.random_booking_id, tbm.hours,tbm.date,tbm.booking_time, tbm.coupon_code,
                       um.name,um.owner_company_name, um.f_name,um.l_name,um.image,um.address,
                       tm.trip_id, tm.user_id, tbm.discount, tbm.coupon_discount, tm.longitude,tm.latitude, tm.trip_image, tm.captain_name_english,
                       tm.boat_id, tm.pickup_point, tm.advertisement_type, tbm.ticket_count, tm.destination_id, ttm.name_english AS trip_type_name,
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
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        trip_arr: [],
      });
    }

    const slots_array = await getBookedSlotsByBookingId(trip_booking_id);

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

    tripAddons.forEach((addon) => {
      const ratingsName =
        [addon.addon_name, addon.addon_name_arabic] || "Others";
      const addonName = addon.addon_name;

      const subAddon = {
        addon_subcategory_id: addon.sub_addon_id,
        subAddon_name:
          [addon.sub_category_name, addon.sub_category_name_arabic] || "NA",
        price: addon.price_per_quantity
          ? Number(addon.price_per_quantity).toFixed(2)
          : "0.00",
        quantity: addon.quantity,
        total_price: addon.price_per_quantity
          ? (Number(addon.price_per_quantity) * Number(addon.quantity)).toFixed(
            2
          )
          : "0.00",
        image: addon.image || null,
      };

      const existingAddon = groupedAddons.find(
        (item) => item.addon_name1 === addonName
      );
      if (existingAddon) {
        existingAddon.subAddons.push(subAddon);
      } else {
        groupedAddons.push({
          trip_booking_item_id: addon.trip_booking_item_id,
          addon_id: addon.addon_id,
          addon_name: ratingsName,
          addon_name1: addon.addon_name,
          addon_image: addon.addon_image,
          subAddons: [subAddon],
        });
      }
    });

    // ADDONS FOR BILL
    let tripbillAddons = tripAddons;
    let billAddons = [];

    tripbillAddons.forEach((addon) => {
      const ratingsName =
        [addon.addon_name, addon.addon_name_arabic] || "Others";
      const addonName = addon.addon_name;

      const subTotal =
        addon.price_per_quantity && addon.quantity
          ? Number(addon.price_per_quantity) * Number(addon.quantity)
          : 0;

      const subAddon = {
        addon_subcategory_id: addon.sub_addon_id,
        subAddon_name:
          [addon.sub_category_name, addon.sub_category_name_arabic] || "NA",
        price: addon.price_per_quantity
          ? Number(addon.price_per_quantity).toFixed(2)
          : "0.00",
        quantity: addon.quantity || 0,
        total_price: subTotal.toFixed(2),
        image: addon.image || null,
      };

      const existingAddon = billAddons.find(
        (item) => item.addon_name[0] === addonName
      );
      if (existingAddon) {
        existingAddon.subAddons.push(subAddon);
        existingAddon.total_subaddon_amount += subTotal;
      } else {
        billAddons.push({
          addon_id: addon.addon_id,
          addon_name: ratingsName,
          total_subaddon_amount: subTotal,
          subAddons: [subAddon],
        });
      }
    });

    billAddons = billAddons.map((addon) => ({
      ...addon,
      total_subaddon_amount: addon.total_subaddon_amount.toFixed(2),
    }));

    let data = ViewTrip[0];


    let formattedStartTimes = "NA";
    if (slots_array && slots_array.length > 0) {
      formattedStartTimes = slots_array
        .map(slot => slot.start_time)  // already formatted like "03:00 PM"
        .join(", ");
    }
    const trip_arr = {
      trip_id: data.trip_id,
      random_booking_id: data.random_booking_id,
      trip_status: data.trip_status,
      ticket_count: data.ticket_count,
      advertisement_type: data.advertisement_type,
      trip_status_label:
        data.trip_status == 0
          ? "Upcoming"
          : data.trip_status == 1
            ? "Ongoing"
            : data.trip_status == 2
              ? "Completed"
              : "NA",
      cancle_status: data.cancle_status,
      cancle_status_label: "0 = not cancel, 1 = cancal",
      captain_name_english: data.captain_name_english,
      pickup_point: data.pickup_point,
      latitude: data.latitude,
      longitude: data.longitude,
      owner_company_name: data.owner_company_name,
      owner_id: data.user_id,
      owner_name: data.name,
      f_name: data.f_name,
      l_name: data.l_name,
      image: data.image,
      coupon_code: data.coupon_code || "NA",
      discount: data.discount,
      coupon_discount: data.coupon_discount,
      booking_time: moment(data.booking_time, "HH:mm:ss").format("hh:mm"),
      date: moment(data.date).format("MMM DD, YYYY"),
      // formated_date:
      //   moment(data.date).format("MMM DD, YYYY") +
      //   " at " +
      //   moment(data.booking_time, "HH:mm:ss").format("hh:mm A"),


      formated_date:
        moment(data.date).format("MMM DD, YYYY") +
        " at " +
        formattedStartTimes,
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
      destination_id: data.destination_id,
      boat_year: data.boat_year,
      trip_type_id: data.trip_type_id,
      destination: [data.destination_english, data.destination_arabic],
      slots_booked: slots_array,
    };

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      trip_arr: trip_arr,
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

async function getSelectedTripRatings(user_id, trip_booking_id) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT rating_review_id, user_id, clean, total_rating, hospitality, captain, time, owner_id, trip_id, trip_booking_id, addon_id, total_rating, review FROM rating_review_master WHERE user_id = ? AND trip_booking_id = ? AND delete_flag = 0";
    connection.query(sqlSelect, [user_id, trip_booking_id], (error, result) => {
      if (error) {
        return reject(error.message);
      }
      if (result.length > 0) {
        return resolve(
          result.length > 0
            ? {
              total_rating:
                result[0].total_rating != null ? result[0].total_rating : 0,
              review: result[0].review,
              total_rating: result[0].total_rating,
              hospitality: result[0].hospitality,
              captain: result[0].captain,
              clean: result[0].clean,
              time: result[0].time,
            }
            : "NA"
        );
      } else {
        return resolve("NA");
      }
    });
  });
}

async function getAddoneRating(addon_id, user_id, trip_booking_id) {
  return new Promise((resolve, reject) => {
    var sqlSelect =
      "SELECT user_id, trip_booking_id, addon_id, rating FROM addon_rating_master WHERE addon_id = ? AND user_id = ? AND trip_booking_id = ? AND delete_flag = 0";
    connection.query(
      sqlSelect,
      [addon_id, user_id, trip_booking_id],
      (error, result) => {
        if (error) {
          return reject(error.message);
        }
        if (result.length > 0) {
          return resolve(result[0].rating != null ? result[0].rating : 0);
        } else {
          return resolve(0);
        }
      }
    );
  });
}

const getTripAddonController = async (request, response) => {
  var { trip_id, user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1 ";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    const CheckTrip = await new Promise((resolve, reject) => {
      const check =
        "SELECT trip_booking_id FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0";
      connection.query(check, [trip_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckTrip.length == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "trip not found",
      });
    }




    // var sqlSelect = "SELECT tam.trip_addon_id,am.icon_image, tam.addon_id, am.addon_name ,am.addon_name_arabic FROM trip_addon_master tam JOIN addon_master am ON tam.addon_id = am.addon_id WHERE tam.delete_flag = 0 AND tam.trip_id = ? Group By tam.addon_id ORDER BY tam.trip_addon_id DESC";
    var sqlSelect =
      "SELECT tam.trip_booking_item_id, am.image as addon_image, tam.addon_id, tam.sub_addon_id, tam.trip_id,tam.quantity, tam.price_per_quantity as price_per_quantity,am.addon_name, am.addon_name_arabic FROM trip_booking_item_master tam LEFT JOIN addon_master am ON tam.addon_id = am.addon_id  WHERE tam.trip_booking_id = ? AND tam.delete_flag = 0 GROUP BY  tam.addon_id";
    connection.query(sqlSelect, [trip_id], async (error, result) => {
      if (error) {
        return reject(error.message);
      }

      var addon_arr = [];
      if (result.length <= 0) {
        addon_arr = [];
      }

      var totalRatingArr = await getSelectedTripRatings(user_id, trip_id);

      if (result.length > 0) {
        for (var data of result) {
          addon_arr.push({
            trip_addon_id: data.trip_addon_id,
            addon_id: data.addon_id,
            addon_rating: await getAddoneRating(
              data.addon_id,
              user_id,
              trip_id
            ),
            addon_name: [data.addon_name, data.addon_name_arabic],
          });
        }
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          addone_arr: addon_arr.length > 0 ? addon_arr : "NA",
          total_rating:
            totalRatingArr != "NA" ? totalRatingArr.total_rating : 0,
          review: totalRatingArr != "NA" ? totalRatingArr.review : "NA",
          captain: totalRatingArr != "NA" ? totalRatingArr.captain : 0,
          hospitality: totalRatingArr != "NA" ? totalRatingArr.hospitality :
            0,
          clean: totalRatingArr != "NA" ? totalRatingArr.clean : 0,
          time: totalRatingArr != "NA" ? totalRatingArr.time : 0,

        });
      } else {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataFound,
          addone_arr: "NA",
          total_rating:
            totalRatingArr != "NA" ? totalRatingArr.total_rating : 0,
          review: totalRatingArr != "NA" ? totalRatingArr.review : "NA",
          captain: totalRatingArr != "NA" ? totalRatingArr.captain : 0,
          hospitality: totalRatingArr != "NA" ? totalRatingArr.hospitality :
            0,
          clean: totalRatingArr != "NA" ? totalRatingArr.clean : 0,
          time: totalRatingArr != "NA" ? totalRatingArr.time : 0,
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

//get all activities list
const getAllActivityList = async (request, response) => {
  const { user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1 ";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    // if (CheckUser.length == 0) {
    //   return response
    //     .status(200)
    //     .json({ success: false, msg: languageMessage.msgUserNotFound });
    // }
    // if (CheckUser[0].active_flag == 0) {
    //   return response.status(200).json({
    //     success: false,
    //     msg: languageMessage.accountdeactivated,
    //     active_status: 0,
    //   });
    // }

    const fetch = await new Promise((resolve, reject) => {
      const fetchsql =
        "SELECT trip_type_id, image, name_english, name_arabic, createtime FROM trip_type_master WHERE delete_flag = 0";
      connection.query(fetchsql, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    if (fetch.length == 0) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataNotFound,
        activity_arr: [],
      });
    }

    fetch.map((item) => {
      item.activity_name = [item.name_english, item.name_arabic];
      item.createtime = moment(item.createtime).format("DD-MM-YYYY hh:mm A");
    });

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      activity_arr: fetch,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};

const filterTripBookingByTriptypeId = async (request, response) => {
  const { trip_type_id, user_id } = request.query;
  try {
    if (!trip_type_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_type_id",
      });
    }

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1 ";
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    }
    if (CheckUser[0].active_flag == 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    const CheckTriptype = await new Promise((resolve, reject) => {
      const query =
        "SELECT trip_type_id FROM trip_type_master WHERE trip_type_id = ? AND delete_flag = 0";
      connection.query(query, [trip_type_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckTriptype.length == 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.activityNotFound });
    }

    //get activity
    const getActivity = await new Promise((resolve, reject) => {
      let getsql =
        "SELECT trip_booking_id, random_booking_id, user_id, trip_id, date, hours, booking_time, hours_price, captain_fee, total_amount, addon_total_amount, transaction_id, cancle_status, cancle_reason, createtime FROM trip_booking_master WHERE trip_type_id = ? AND delete_flag = 0 AND user_id = ?";
      connection.query(getsql, [trip_type_id, user_id], (err, res) => {
        if (err) {
          reject(err);
        } else {
          resolve(res);
        }
      });
    });

    if (getActivity.length == 0) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataNotFound,
        data: [],
      });
    }

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      data: getActivity,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

const getAllPickupPoints = async (request, response) => {
  const { user_id, destination_id } = request.query;

  try {
    // Validate inputs
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!destination_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "destination_id",
      });
    }

    // Check user validity
    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    // Fetch pickup points
    const getPickup = await new Promise((resolve, reject) => {
      const query = `SELECT trip_id, pickup_point, latitude, longitude, createtime 
                     FROM trip_master 
                     WHERE destination_id = ? AND delete_flag = 0`;
      connection.query(query, [destination_id], (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    if (getPickup.length === 0) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataNotFound,
        data: [],
      });
    }

    // Format and remove duplicates based on lat-lng
    const formattedPickupPoints = [];
    const seen = new Set();

    for (const item of getPickup) {
      const lat = parseFloat(item.latitude);
      const lng = parseFloat(item.longitude);
      const key = `${lat},${lng}`; // Unique key for grouping

      if (!seen.has(key)) {
        seen.add(key);
        formattedPickupPoints.push({
          name: item.pickup_point,
          position: `LatLng(${lat}, ${lng})`,
        });
      }
    }

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      data: formattedPickupPoints,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

const getAllPropertyPickupPoints = async (request, response) => {
  const { user_id, city_id, property_type_id } = request.query;

  try {

    /* ---------- VALIDATION ---------- */

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!city_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "city_id",
      });
    }

    if (!property_type_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_type_id",
      });
    }

    /* ---------- USER CHECK ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag 
        FROM user_master 
        WHERE user_id = ? 
        AND delete_flag = 0 
        AND user_type = 1
      `;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    /* ---------- FETCH PROPERTY PICKUP POINTS ---------- */

    const getPickup = await new Promise((resolve, reject) => {

      const query = `
        SELECT 
          pam.property_ad_id,
          pam.address,
          pam.latitude,
          pam.longitude

        FROM property_advertisement_master pam

        LEFT JOIN property_master prm
          ON prm.property_id = pam.property_id

        WHERE pam.city_id = ?
        AND prm.property_type = ?
        AND pam.delete_flag = 0
      `;

      connection.query(query, [city_id, property_type_id], (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });

    });

    if (getPickup.length === 0) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataNotFound,
        data: [],
      });
    }

    /* ---------- REMOVE DUPLICATES (LAT-LNG BASED) ---------- */

    const formattedPickupPoints = [];
    const seen = new Set();

    for (const item of getPickup) {

      const lat = parseFloat(item.latitude);
      const lng = parseFloat(item.longitude);

      if (!lat || !lng) continue;

      const key = `${lat},${lng}`;

      if (!seen.has(key)) {
        seen.add(key);

        formattedPickupPoints.push({
          name: item.address,
          position: `LatLng(${lat}, ${lng})`,
        });
      }
    }

    /* ---------- RESPONSE ---------- */

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      data: formattedPickupPoints,
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};

const downloadApp = async (request, response) => {
  response.send(
    `
    <!DOCTYPE html>
    <html lang="en-US">
    <head>
        <title>Aventra</title>
        <meta http-equiv="content-type" content="text/html; charset=utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta property="og:image" content="https://www.fiveprogrammers.com/assets/img/meta_img.jpg" /> 
    </head>
    <body>
        <section>
            <div class="btn-holder">
                <a class="btn" href="https://apps.apple.com" style="padding-left: 0;">
                    <img alt="" src="https://aventra-co.com/app/server/downloadImg/appstore.png">
                </a>
                <a class="btn" href="https://play.google.com"> 
                    <img alt="" src="https://aventra-co.com/app/server/downloadImg/googleplay.png">
                </a>
            </div>
        </section>
    </body>
    </html>
  `
  );
};

//deep link urls
// const shareTrip = async (request, response) => {
//   const get_link = request.query.link;

//   // Extract ride_id from the link using regex
//   const regex = /trip_id\/(\d+)/;
//   const match = get_link.match(regex);

//   let trip_id;

//   if (match) {
//     trip_id = match[1];
//     console.log("trip_id:", trip_id);
//   } else {
//     console.log("No trip_id found in the link");
//     return response
//       .status(200)
//       .json({ success: false, msg: languageMessage.msgDataNotFound });
//   }

//   try {
//     const sql =
//       "SELECT trip_id, captain_name_english, random_id, contact_number, pickup_point, max_people, description_english, from_time, to_time, price_per_hour, minimum_hours, idle_hours FROM trip_master WHERE trip_id = ?";
//     connection.query(sql, [trip_id], async (err, result) => {
//       if (err) {
//         return response.status(200).json({
//           success: false,
//           msg: languageMessage.internalServerError,
//           error: err.message,
//         });
//       }

//       if (result.length === 0) {
//         return response
//           .status(200)
//           .json({ success: false, msg: languageMessage.msgDataNotFound });
//       }

//       // Optional Open Graph image (using your app logo or any placeholder)
//       const image =
//         "https://aventra-co.com/app/server/logo/logo.png";

//       return response.send(`
//                 <!DOCTYPE html>
//                 <html>
//                 <head>
//                     <title>Aventra App</title>
//                     <meta property="og:image" content="${image}" />
//                     <script src='//code.jquery.com/jquery-1.11.2.min.js'></script>
//                     <script>
//                         (function() {
//                             var app = {
//                                 launchApp: function() {
//                                     var get_link = '${get_link}';
//                                     window.location.replace(get_link);
//                                     this.timer = setTimeout(this.openWebApp, 3000);
//                                 },
//                                 openWebApp: function() {
//                                     window.location.replace("https://aventra-co.com/app/server/userAPI/downloadApp");
//                                 }
//                             };
//                             app.launchApp();
//                         })();
//                     </script>
//                     <style type="text/css">
//                         .twitter-detect {
//                             display: none;
//                         }
//                     </style>
//                 </head>
//                 <body>
//                     <p>Redirecting to the trip in Aventra...</p>
//                 </body>
//                 </html>
//             `);
//     });
//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//     });
//   }
// }

const shareTrip = async (request, response) => {

  const get_link = request.query.link;

  try {

    if (!get_link) {
      return response.status(200).json({
        success: false,
        msg: "Link is required"
      });
    }

    /* ---------- DETECT TYPE ---------- */

    let type = null;
    let id = null;

    const tripMatch = get_link.match(/trip_id\/(\d+)/);
    const propertyMatch = get_link.match(/property_ad_id\/(\d+)/);

    if (tripMatch) {
      type = "trip";
      id = tripMatch[1];
    } else if (propertyMatch) {
      type = "property";
      id = propertyMatch[1];
    } else {
      return response.status(200).json({
        success: false,
        msg: "Invalid deep link"
      });
    }

    /* ---------- FETCH DATA BASED ON TYPE ---------- */

    let image = "https://aventra-co.com/app/server/logo/logo.png";
    let title = "Aventra";
    let description = "Explore Aventra";

    if (type === "trip") {

      const result = await new Promise((resolve, reject) => {
        const sql = `
          SELECT trip_id, trip_name_english, description_english
          FROM trip_master
          WHERE trip_id = ?`;
        connection.query(sql, [id], (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
      });

      if (result.length === 0) {
        return response.status(200).json({
          success: false,
          msg: "Trip not found"
        });
      }

      title = result[0].trip_name_english || "Trip";
      description = result[0].description_english || "Trip details";

    }

    if (type === "property") {

      const result = await new Promise((resolve, reject) => {
        const sql = `
          SELECT prm.property_name_english, pam.description_english
          FROM property_advertisement_master pam
          JOIN property_master prm ON pam.property_id = prm.property_id
          WHERE pam.property_ad_id = ?`;
        connection.query(sql, [id], (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
      });

      if (result.length === 0) {
        return response.status(200).json({
          success: false,
          msg: "Property not found"
        });
      }

      title = result[0].property_name_english || "Property";
      description = result[0].description_english || "Property details";
    }

    /* ---------- RESPONSE (DEEPLINK HANDLER PAGE) ---------- */

    return response.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>${title}</title>

          <!-- Open Graph -->
          <meta property="og:title" content="${title}" />
          <meta property="og:description" content="${description}" />
          <meta property="og:image" content="${image}" />

          <script>
              (function() {

                  var get_link = '${get_link}';

                  var app = {
                      launchApp: function() {
                          window.location.replace(get_link);

                          setTimeout(function() {
                              window.location.replace("https://aventra-co.com/app/server/userAPI/downloadApp");
                          }, 3000);
                      }
                  };

                  app.launchApp();

              })();
          </script>
      </head>

      <body>
          <p>Redirecting to Aventra...</p>
      </body>
      </html>
    `);

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: "Internal server error",
      error: error.message
    });
  }
}


const cancelTripStatus = async (request, response) => {
  const { user_id, trip_booking_id, cancle_reason } = request.body;

  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!cancle_reason) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "cancle_reason",
      });
    }

    if (!trip_booking_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_booking_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    let userName = CheckUser[0].name;

    const CheckBooking = await new Promise((resolve, reject) => {
      const query = `SELECT trip_booking_id, trip_id, cancle_status, date FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0`;
      connection.query(query, [trip_booking_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckBooking.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.bookingNotFound,
      });
    }

    if (CheckBooking[0].cancle_status == 1) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.tripAlreadyCancelled,
      });
    }

    const tripId = CheckBooking[0].trip_id;
    const bookingDate = moment(CheckBooking[0].date);
    const todayDate = moment();

    const CheckTrip = await new Promise((resolve, reject) => {
      const query = `SELECT trip_id, free_to_cancel FROM trip_master WHERE trip_id = ? AND delete_flag = 0`;
      connection.query(query, [tripId], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckTrip.length === 0) {
      return response.status(200).json({
        success: false,
        msg: "Trip not found",
      });
    }

    const FreeToCancel = CheckTrip[0].free_to_cancel || 0;
    const cancelLimitDate = bookingDate.clone().subtract(FreeToCancel, "days");

    if (todayDate.isAfter(cancelLimitDate)) {
      return response.status(200).json({
        success: false,
        msg: [
          `You can no longer cancel this trip. Free cancellation was allowed only until ${cancelLimitDate.format(
            "DD-MM-YYYY"
          )}`,
          `لم يعد بإمكانك إلغاء هذه الرحلة. كان يُسمح بالإلغاء المجاني حتى ${cancelLimitDate.format(
            "DD-MM-YYYY"
          )}`,
        ],
      });
    }

    const updateStatus = await new Promise((resolve, reject) => {
      const query = `UPDATE trip_booking_master 
                           SET cancle_status = 1, cancle_reason = ? 
                           WHERE trip_booking_id = ? AND user_id = ? AND delete_flag = 0`;
      connection.query(
        query,
        [cancle_reason, trip_booking_id, user_id],
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
    });

    if (updateStatus.affectedRows > 0) {
      const tripDetails = await new Promise((resolve, reject) => {
        const query = `SELECT tm.trip_name_english, tm.user_id, dm.destination_english 
                               FROM trip_master tm
                               JOIN destination_master dm ON tm.destination_id = dm.destination_id
                               WHERE tm.trip_id = ?`;
        connection.query(query, [tripId], (error, result) => {
          if (error) reject(error);
          else resolve(result[0]);
        });
      });

      const ownerId = tripDetails.user_id;
const action = "trip_cancellation";
const action_id = trip_booking_id;
const title = "Trip Cancelled";
const message = `Your trip to ${tripDetails.destination_english} has been cancelled.`;
const message1 = `Your trip to ${tripDetails.destination_english} has been cancelled by ${userName}`;

// Notify USER
await new Promise((resolve) => {
  getNotificationArrSingle(
    ownerId,    // sender
    user_id,    // receiver ✅
    action, action_id,
    title, title, title, title, title,
    message, message, message, message, message,
    {
      user_id: ownerId,       // sender ✅
      other_user_id: user_id, // receiver ✅
      action_id,
      action,
      trip_id: tripId,
      booking_id: trip_booking_id,
    },
    async (notification_arr_check) => {
      let notification_arr_check_new = [notification_arr_check];
      if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
        await oneSignalNotificationSendCall(notification_arr_check_new); // user app ✅
      }
      resolve(notification_arr_check);
    }
  );
});

// Notify OWNER
await new Promise((resolve) => {
  getNotificationArrSingleOwner(
    user_id,    // sender
    ownerId,    // receiver ✅
    action, action_id,
    title, title, title, title, title,
    message1, message1, message1, message1, message1,
    {
      user_id: user_id,       // sender ✅
      other_user_id: ownerId, // receiver ✅
      action_id,
      action,
      trip_id: tripId,
      booking_id: trip_booking_id,
    },
    async (notification_arr_check) => {
      let notification_arr_check_new = [notification_arr_check];
      if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
        await oneSignalNotificationSendCallOwner(notification_arr_check_new); // owner app ✅
      }
      resolve(notification_arr_check);
    }
  );
});

      // cancel slot status
      let cancelSlot = await new Promise((resolve, reject) => {
        let slotSql = "UPDATE trip_booking_slots_master SET cancel_status = 1 AND delete_flag = 1 WHERE trip_booking_id = ?"
        connection.query(slotSql, [trip_booking_id], (err, res) => {
          if (err) reject(err)
          else resolve(res)
        })
      })

      if (cancelSlot.affectedRows > 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgtripCancelled,
        });
      }


      return response.status(200).json({
        success: true,
        msg: languageMessage.msgtripCancelled,
      });
    } else {
      return response.status(200).json({
        success: false,
        msg: languageMessage.internalServerError,
      });
    }
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

const cancelPropertyBooking = async (request, response) => {
  const { user_id, property_booking_id, cancle_reason } = request.body;

  try {
    /* ---------- VALIDATION ---------- */

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!cancle_reason) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "cancle_reason",
      });
    }

    if (!property_booking_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_booking_id",
      });
    }

    /* ---------- CHECK USER ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, name, active_flag 
        FROM user_master 
        WHERE user_id = ? AND delete_flag = 0 AND user_type = 1
      `;
      connection.query(query, [user_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    const userName = CheckUser[0].name;

    /* ---------- CHECK BOOKING ---------- */

    const CheckBooking = await new Promise((resolve, reject) => {
      const query = `
        SELECT property_booking_id, property_ad_id, cancle_status, checkin_date
        FROM property_booking_master 
        WHERE property_booking_id = ? AND delete_flag = 0
      `;
      connection.query(query, [property_booking_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (CheckBooking.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Booking not found", ""],
      });
    }

    if (CheckBooking[0].cancle_status == 1) {
      return response.status(200).json({
        success: false,
        msg: ["Booking already cancelled", ""],
      });
    }

    const propertyAdId = CheckBooking[0].property_ad_id;
    const bookingDate = moment(CheckBooking[0].checkin_date);
    const todayDate = moment();

    /* ---------- GET PROPERTY FREE CANCEL DAYS ---------- */

    const CheckProperty = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, free_cancel_days 
        FROM property_advertisement_master 
        WHERE property_ad_id = ? AND delete_flag = 0
      `;
      connection.query(query, [propertyAdId], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (CheckProperty.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Property not found", ""],
      });
    }

    const ownerId = CheckProperty[0].user_id;
    const freeCancelDays = CheckProperty[0].free_cancel_days || 0;

    const cancelLimitDate = bookingDate.clone().subtract(freeCancelDays, "days");

    /* ---------- CHECK CANCEL ELIGIBILITY ---------- */

    if (todayDate.isAfter(cancelLimitDate)) {
      return response.status(200).json({
        success: false,
        msg: [
          `You can no longer cancel this booking. Free cancellation was allowed only until ${cancelLimitDate.format("DD-MM-YYYY")}`,
          `لم يعد بإمكانك إلغاء هذا الحجز. كان الإلغاء المجاني متاحًا حتى ${cancelLimitDate.format("DD-MM-YYYY")}`,
        ],
      });
    }

    /* ---------- UPDATE BOOKING ---------- */

    const updateStatus = await new Promise((resolve, reject) => {
      const query = `
        UPDATE property_booking_master 
        SET cancle_status = 1, cancle_reason = ?, booking_status = 3, updatetime = now()
        WHERE property_booking_id = ? 
        AND user_id = ? 
        AND delete_flag = 0
      `;
      connection.query(query, [ cancle_reason, property_booking_id, user_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (updateStatus.affectedRows === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.internalServerError,
        key: 'not updated'
      });
    }
    
    /* ---------- NOTIFICATIONS ---------- */

const action = "property_cancellation";
const action_id = property_booking_id;
const title = "Property Booking Cancelled";
const message = `Your property booking has been cancelled.`;
const messageOwner = `Property booking has been cancelled by ${userName}`;

// Notify OWNER
await new Promise((resolve) => {
  getNotificationArrSingleOwner(
    user_id,
    ownerId,
    action, action_id,
    title, title, title, title, title,
    messageOwner, messageOwner, messageOwner, messageOwner, messageOwner,
    {
      user_id: user_id,
      other_user_id: ownerId,
      action_id,
      action,
      property_ad_id: propertyAdId,
      booking_id: property_booking_id,
    },
    async (notification_arr_check) => {
      let notification_arr_check_new = [notification_arr_check]; // ← wrap in array
      if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
        await oneSignalNotificationSendCallOwner(notification_arr_check_new); // ← owner app
      }
      resolve(notification_arr_check);
    }
  );
});

// Notify USER
await new Promise((resolve) => {
  getNotificationArrSingle(
    ownerId,
    user_id,
    action, action_id,
    title, title, title, title, title,
    message, message, message, message, message,
    {
      user_id: ownerId,
      other_user_id: user_id,
      action_id,
      action,
      property_ad_id: propertyAdId,
      booking_id: property_booking_id,
    },
    async (notification_arr_check) => {
      let notification_arr_check_new = [notification_arr_check]; // ← wrap in array
      if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
        await oneSignalNotificationSendCall(notification_arr_check_new); // ← user app
      }
      resolve(notification_arr_check);
    }
  );
})


    /* ---------- SUCCESS ---------- */

    return response.status(200).json({
      success: true,
      msg: ["Property booking cancelled successfully",""],
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message || error,
    });
  }
}

const updateBookingStatus = async (request, response) => {
  try {
    const sql =
      "SELECT trip_booking_id, date, trip_status FROM trip_booking_master WHERE delete_flag = 0";
    connection.query(sql, async (err, result) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      if (result.length === 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataNotFound,
          dateArray: [],
        });
      }

      const today = new Date().toLocaleDateString("en-CA");
      const dateArray = [];
      const current_time = moment().format("HH:mm:ss")
      const kuwait_time = moment().utcOffset(3).format("HH:mm:ss")
      const india_time = moment().utcOffset(5.5).format("HH:mm:ss");

      for (const row of result) {
        const bookingDate = new Date(row.date).toLocaleDateString("en-CA");

        let newStatus = null;

        if (bookingDate === today && row.trip_status !== 1) {
          newStatus = 1; // Ongoing
        } else if (bookingDate < today && row.trip_status !== 2) {
          newStatus = 2; // Completed
        }

        if (newStatus !== null) {
          await new Promise((resolve, reject) => {
            const updateQuery =
              "UPDATE trip_booking_master SET trip_status = ? WHERE trip_booking_id = ?";
            connection.query(
              updateQuery,
              [newStatus, row.trip_booking_id],
              (err2) => {
                if (err2) reject(err2);
                else resolve();
              }
            );
          });

          dateArray.push({
            trip_booking_id: row.trip_booking_id,
            bookingDate,
            today,
            updated_status: newStatus
            
          });
        }
      }

      return response.status(200).json({
        success: true,
        msg: "Trip statuses updated successfully",
        dateArray,
        current_time, kuwait_time, india_time
      });
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}



// const updatePropertyBookingToOngoing = async (request, response) => {
//   try {

//     const sql = `
//       SELECT property_booking_id, checkin_date, checkout_date, booking_status
//       FROM property_booking_master
//       WHERE delete_flag = 0
//       AND payment_status = 1
//     `;

//     connection.query(sql, async (err, result) => {

//       if (err) {
//         return response.status(200).json({
//           success: false,
//           msg: languageMessage.internalServerError,
//           error: err.message,
//         });
//       }

//       if (result.length === 0) {
//         return response.status(200).json({
//           success: true,
//           msg: languageMessage.msgDataNotFound,
//           data: [],
//         });
//       }

//       const today = new Date().toLocaleDateString("en-CA");
//       let updatedArr = [];

//       for (const row of result) {

//         const checkinDate = new Date(row.checkin_date).toLocaleDateString("en-CA");
//         const checkoutDate = new Date(row.checkout_date).toLocaleDateString("en-CA");

//         // ✅ ONGOING LOGIC (past + today active stays)
//         if (
//           checkinDate <= today &&
//           checkoutDate >= today &&
//           row.booking_status !== 1
//         ) {

//           await new Promise((resolve, reject) => {

//             const updateQuery = `
//               UPDATE property_booking_master
//               SET booking_status = 1
//               WHERE property_booking_id = ?
//             `;

//             connection.query(updateQuery, [row.property_booking_id], (err2) => {
//               if (err2) reject(err2);
//               else resolve();
//             });

//           });

//           updatedArr.push({
//             property_booking_id: row.property_booking_id,
//             checkinDate,
//             checkoutDate,
//             updated_status: 1
//           });
//         }
//       }

//       return response.status(200).json({
//         success: true,
//         msg: "Property bookings set to ONGOING",
//         data: updatedArr,
//       });

//     });

//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//     });
//   }
// }

const updatePropertyBookingToOngoing = async (request, response) => {
  try {

    const sql = `
      SELECT property_booking_id, checkin_date, checkout_date, booking_status
      FROM property_booking_master
      WHERE delete_flag = 0
      AND payment_status = 1
    `;

    connection.query(sql, async (err, result) => {

      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      if (result.length === 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataNotFound,
          data: [],
        });
      }

      // ✅ INDIA TODAY DATE (FIXED)
      const today = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");

      let updatedArr = [];

      for (const row of result) {

        // ✅ Proper date formatting
        const checkinDate = moment(row.checkin_date).format("YYYY-MM-DD");
        const checkoutDate = moment(row.checkout_date).format("YYYY-MM-DD");

        // ✅ ONGOING LOGIC (only pending → ongoing)
        if (
          checkinDate <= today &&
          checkoutDate >= today &&
          row.booking_status === 0   // ✅ important fix
        ) {

          await new Promise((resolve, reject) => {

            const updateQuery = `
              UPDATE property_booking_master
              SET booking_status = 1
              WHERE property_booking_id = ?
            `;

            connection.query(updateQuery, [row.property_booking_id], (err2) => {
              if (err2) reject(err2);
              else resolve();
            });

          });

          updatedArr.push({
            property_booking_id: row.property_booking_id,
            checkinDate,
            checkoutDate,
            updated_status: 1
          });
        }
      }

      return response.status(200).json({
        success: true,
        msg: "Property bookings set to ONGOING",
        data: updatedArr,
      });

    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

const updatePropertyBookingToCompleted = async (request, response) => {
  try {


    const sql = `
      SELECT property_booking_id, checkout_date, booking_status
      FROM property_booking_master
      WHERE delete_flag = 0
      AND payment_status = 1
    `;

    connection.query(sql, async (err, result) => {

      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      if (result.length === 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataNotFound,
          data: [],
        });
      }

      // ✅ INDIA TODAY DATE (FIXED)
      const today = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");

      let updatedArr = [];

      for (const row of result) {

        // ✅ PROPER DATE FORMAT (FIXED)
        const checkoutDate = moment(row.checkout_date).format("YYYY-MM-DD");

        // ✅ COMPLETED LOGIC (<= today)
        if (
          checkoutDate <= today &&
          row.booking_status !== 2
        ) {

          await new Promise((resolve, reject) => {

            const updateQuery = `
              UPDATE property_booking_master
              SET booking_status = 2
              WHERE property_booking_id = ?
            `;

            connection.query(updateQuery, [row.property_booking_id], (err2) => {
              if (err2) reject(err2);
              else resolve();
            });

          });

          updatedArr.push({
            property_booking_id: row.property_booking_id,
            checkoutDate,
            updated_status: 2
          });
        }
      }

      return response.status(200).json({
        success: true,
        msg: "Property bookings set to COMPLETED",
        data: updatedArr,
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


const getHistoryUser = async (request, response) => {
  const { user_id } = request.query;

  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    // const getTrip = `
    //   SELECT tbm.trip_booking_id, tbm.booking_time, tbm.random_booking_id,
    //          tm.trip_id, tm.trip_image, tm.random_id, tm.advertisement_type, tbm.ticket_count, tm.boat_id, tbm.total_amount,
    //          tbm.date, bm.boat_name_english, tbm.trip_status, tbm.cancle_status
    //   FROM trip_master tm
    //   JOIN boat_master bm ON tm.boat_id = bm.boat_id
    //   JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id
    //   WHERE tm.delete_flag = 0
    //     AND tbm.user_id = ?
    //     AND (tbm.date < ? OR cancle_status = 1) 

    //   ORDER BY tbm.trip_booking_id DESC
    // `;

    const getTrip = `
      SELECT tbm.trip_booking_id, tbm.booking_time, tbm.random_booking_id,
             tm.trip_id, tm.trip_image, tm.random_id, tm.advertisement_type, 
             tbm.ticket_count, tm.boat_id, tbm.total_amount,
             tbm.date, bm.boat_name_english, tbm.trip_status, tbm.cancle_status
      FROM trip_master tm
      JOIN boat_master bm ON tm.boat_id = bm.boat_id
      JOIN trip_booking_master tbm ON tbm.trip_id = tm.trip_id
      WHERE tm.delete_flag = 0
        AND tbm.user_id = ?
        AND (
              tbm.date < ? 
              OR tbm.cancle_status = 1
              OR tbm.trip_status = 2
            )
      ORDER BY tbm.trip_booking_id DESC
`;


    connection.query(getTrip, [user_id, kuwaitTime], async (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      if (res.length === 0) {
        return response.status(200).json({
          success: true,
          msg: languageMessage.msgDataNotFound,
          trip_array: [],
        });
      }


      const modifiedResult = await Promise.all(
        res.map(async (trip) => {
          const slotArr = await getBookedSlots(trip.trip_id);
          return {
            ...trip,
            date: moment(trip.date).format("DD-MM-YYYY"),
            trip_status: trip.cancle_status === 1 ? 3 : trip.trip_status,
            slots: slotArr,
          };
        })
      );

      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        trip_array: modifiedResult,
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



// const getAvailableSlotStatus = async (request, response) => {
//   const { trip_id, user_id, boat_id, date, advertisement_type = 0 } = request.query;

//   try {
//     if (!trip_id)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "trip_id",
//       });
//     if (!user_id)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "user_id",
//       });
//     if (!boat_id)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "boat_id",
//       });
//     if (!date)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "date",
//       });

//     const CheckUser = await new Promise((resolve, reject) => {
//       const query = `SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
//       connection.query(query, [user_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });

//     const CheckTrip = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT trip_id, max_people FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
//       connection.query(query, [trip_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });
//     if (CheckTrip.length === 0)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msgDataNotFound,
//         key: "trip not found",
//       });

//     const max_people = CheckTrip[0].max_people;

//     const CheckBoat = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT boat_id FROM boat_master WHERE boat_id = ? AND delete_flag = 0";
//       connection.query(query, [boat_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });
//     if (CheckBoat.length === 0)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msgDataNotFound,
//         key: "boat not found",
//       });

//     // Get unavailability for this date and boat
//     const getUnavailability = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT type, from_time, to_time FROM unavailability_master WHERE date = ? AND boat_id = ? AND delete_flag = 0";
//       connection.query(query, [date, boat_id], (err, res) =>
//         err ? reject(err) : resolve(res)
//       );
//     });

//     // If full day unavailable
//     if (getUnavailability.find((u) => u.type == 0)) {
//       return response.status(200).json({
//         success: true,
//         msg: languageMessage.msgDataFound,
//         unavailability_type: 0,
//         slots: [],
//       });
//     }

//     // Get all slots for this trip with booking status
//     const getSlots = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT sm.slot_id, sm.date, sm.start_time, sm.end_time, sm.trip_id,
//                CASE 
//                    WHEN tbsm.trip_booking_slots_id IS NOT NULL AND ? = 0 THEN true 
//                    ELSE false 
//                END AS booking_status
//         FROM slot_master sm
//         LEFT JOIN trip_booking_slots_master tbsm 
//             ON sm.slot_id = tbsm.slot_id 
//             AND sm.trip_id = tbsm.trip_id 
//             AND tbsm.date = ?
//             AND tbsm.delete_flag = 0
//         WHERE sm.trip_id = ? AND sm.delete_flag = 0
//         GROUP BY sm.slot_id
//       `;
//       connection.query(query, [advertisement_type, date, trip_id], (err1, res1) =>
//         err1 ? reject(err1) : resolve(res1)
//       );
//     });

//     // Filter out unavailable slots
//     const availableSlots = getSlots.filter((slot) => {
//       const slotStart = slot.start_time;
//       const slotEnd = slot.end_time;

//       // Exclude if overlaps with any type 1 unavailability
//       const isUnavailable = getUnavailability.some((unavail) => {
//         if (unavail.type != 1) return false;
//         const from = unavail.from_time;
//         const to = unavail.to_time;
//         return !(slotEnd <= from || slotStart >= to);
//       });

//       return !isUnavailable;
//     });

//     // ✅ FIXED: Filter out past slots for current date
//     const today = moment().format("YYYY-MM-DD");
//     // const currentTime = moment(); // Current date + time
//     const currentTime = moment().add(5, "hours").add(30, "minutes"); // Adjusted to IST (UTC+5:30)

//     const requestedDate = moment(date).format("YYYY-MM-DD"); // The date from query param

//     const futureSlots = availableSlots.filter((slot) => {
//       // Only apply time filtering if the requested date is today
//       if (requestedDate !== today) return true;

//       // Combine today's date with slot start time to create a full datetime
//       const slotStartDateTime = moment(`${today} ${slot.start_time}`, "YYYY-MM-DD HH:mm:ss");

//       // Only show slots where start time is in the future
//       return slotStartDateTime.isAfter(currentTime);
//     });

//     // ✅ Compute available ticket count for each slot
//     const formattedSlots = await Promise.all(
//       futureSlots.map(async (slot) => {
//         const bookedCount = await new Promise((resolve, reject) => {
//           const sql = `
//             SELECT SUM(tbm.ticket_count) AS booked_tickets
//             FROM trip_booking_master tbm
//             JOIN trip_booking_slots_master tbsm 
//                 ON tbm.trip_booking_id = tbsm.trip_booking_id
//             WHERE tbm.trip_id = ? AND tbsm.date = ? 
//               AND tbsm.slot_id = ? AND tbm.delete_flag = 0
//           `;
//           connection.query(sql, [trip_id, date, slot.slot_id], (err, res) => {
//             if (err) return reject(err);
//             resolve(res[0].booked_tickets || 0);
//           });
//         });

//         const availableTickets = Math.max(max_people - bookedCount, 0);

//         return {
//           slot_id: slot.slot_id,
//           trip_id: slot.trip_id,
//           date: slot.date,
//           start_time_formated: slot.start_time,
//           start_time: moment(slot.start_time, "HH:mm:ss").format("hh:mm A"),
//           end_time_formated: slot.end_time,
//           end_time: moment(slot.end_time, "HH:mm:ss").format("hh:mm A"),
//           booking_status: !!slot.booking_status,
//           available_ticket_count: availableTickets,
//         };
//       })
//     );

//     return response.status(200).json({
//       success: true,
//       msg: languageMessage.msgDataFound,
//       unavailability_type: 1,
//       slots: formattedSlots,
//     });
//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//     });
//   }
// };

const getAvailableSlotStatus = async (request, response) => {
  const { trip_id, user_id, boat_id, date, advertisement_type = 0 } = request.query;

  try {
    if (!trip_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    if (!boat_id)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "boat_id",
      });
    if (!date)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "date",
      });

    // ✅ Validate user
    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag 
        FROM user_master 
        WHERE user_id = ? AND delete_flag = 0 AND user_type = 1
      `;
      connection.query(query, [user_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });

    // ✅ Validate trip
    const CheckTrip = await new Promise((resolve, reject) => {
      const query = `
        SELECT trip_id, max_people, advertisement_type
        FROM trip_master 
        WHERE trip_id = ? AND delete_flag = 0
      `;
      connection.query(query, [trip_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });
    if (CheckTrip.length === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "trip not found",
      });

    const max_people = CheckTrip[0].max_people;
    let advertisement_type = CheckTrip[0].advertisement_type

    // ✅ Validate boat
    const CheckBoat = await new Promise((resolve, reject) => {
      const query = `
        SELECT boat_id 
        FROM boat_master 
        WHERE boat_id = ? AND delete_flag = 0
      `;
      connection.query(query, [boat_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });
    if (CheckBoat.length === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "boat not found",
      });

    // ✅ Get unavailability for this date and boat
    const getUnavailability = await new Promise((resolve, reject) => {
      const query = `
        SELECT type, from_time, to_time 
        FROM unavailability_master 
        WHERE date = ? AND boat_id = ? AND delete_flag = 0
      `;
      connection.query(query, [date, boat_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    // If full day unavailable
    if (getUnavailability.find((u) => u.type == 0)) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        unavailability_type: 0,
        slots: [],
      });
    }

    // ✅ Get all slots for this trip with basic booking info
    const getSlots = await new Promise((resolve, reject) => {
      const query = `
        SELECT sm.slot_id, sm.date, sm.start_time, sm.end_time, sm.trip_id,
               CASE 
                   WHEN tbsm.trip_booking_slots_id IS NOT NULL AND ? = 0 THEN true 
                   ELSE false 
               END AS booking_status
        FROM slot_master sm
        LEFT JOIN trip_booking_slots_master tbsm 
            ON sm.slot_id = tbsm.slot_id 
            AND sm.trip_id = tbsm.trip_id 
            AND tbsm.date = ?
            AND tbsm.delete_flag = 0
            AND tbsm.cancel_status = 0
        WHERE sm.trip_id = ? AND sm.delete_flag = 0
        GROUP BY sm.slot_id
      `;
      connection.query(query, [advertisement_type, date, trip_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    // ⚡ NEW LOGIC START — check booked slots of same boat in other trips
    const sameBoatBookedSlots = await new Promise((resolve, reject) => {
      const sql = `
        SELECT sm.start_time, sm.end_time
        FROM trip_master tm
        JOIN slot_master sm ON tm.trip_id = sm.trip_id
        JOIN trip_booking_slots_master tbsm ON sm.slot_id = tbsm.slot_id
        WHERE tm.boat_id = ?
          AND tm.delete_flag = 0
          AND sm.delete_flag = 0
          AND tbsm.delete_flag = 0
          AND tbsm.cancel_status = 0
          AND tbsm.date = ?
          AND tm.trip_id != ?   -- exclude same trip
      `;
      connection.query(sql, [boat_id, date, trip_id], (err, res) => {
        if (err) return reject(err);
        resolve(res);
      });
    });
    // ⚡ NEW LOGIC END

    // ✅ Filter out unavailable slots
    const availableSlots = getSlots.filter((slot) => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;

      // Exclude if overlaps with partial unavailability (type=1)
      const isUnavailable = getUnavailability.some((unavail) => {
        if (unavail.type != 1) return false;
        const from = unavail.from_time;
        const to = unavail.to_time;
        return !(slotEnd <= from || slotStart >= to);
      });

      return !isUnavailable;
    });

    // ✅ Exclude past slots if today
    const today = moment().format("YYYY-MM-DD");
    const currentTime = moment().add(3, "hours");;
    // const today = moment().tz("Asia/Kuwait").format("YYYY-MM-DD");
    // const currentTime = moment().tz("Asia/Kuwait");
    const requestedDate = moment(date).format("YYYY-MM-DD");

    const futureSlots = availableSlots.filter((slot) => {
      if (requestedDate !== today) return true;
      const slotStartDateTime = moment(`${today} ${slot.start_time}`, "YYYY-MM-DD HH:mm:ss");
      return slotStartDateTime.isAfter(currentTime);
    });

    // ✅ Format & check available ticket count
    const formattedSlots = await Promise.all(
      futureSlots.map(async (slot) => {
        const bookedCount = await new Promise((resolve, reject) => {
          const sql = `
            SELECT SUM(tbm.ticket_count) AS booked_tickets
            FROM trip_booking_master tbm
            JOIN trip_booking_slots_master tbsm 
                ON tbm.trip_booking_id = tbsm.trip_booking_id
            WHERE tbm.trip_id = ? 
              AND tbsm.date = ? 
              AND tbsm.slot_id = ? 
              AND tbm.delete_flag = 0
              AND tbsm.cancel_status = 0
          `;
          connection.query(sql, [trip_id, date, slot.slot_id], (err, res) => {
            if (err) return reject(err);
            resolve(res[0].booked_tickets || 0);
          });
        });

        const availableTickets = Math.max(max_people - bookedCount, 0);

        // ⚡ Check overlap with same boat booked slots
        const hasOverlap = sameBoatBookedSlots.some((b) => {
          return slot.start_time < b.end_time && slot.end_time > b.start_time;
        });

        return {
          slot_id: slot.slot_id,
          trip_id: slot.trip_id,
          date: slot.date,
          start_time_formated: slot.start_time,
          start_time: moment(slot.start_time, "HH:mm:ss").format("hh:mm A"),
          end_time_formated: slot.end_time,
          end_time: moment(slot.end_time, "HH:mm:ss").format("hh:mm A"),
          booking_status: !!slot.booking_status || hasOverlap,
          available_ticket_count: advertisement_type === 1 ? availableTickets : max_people,
        };
      })
    );

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      unavailability_type: 1,
      slots: formattedSlots,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};



// const getAvailableSlotStatus = async (request, response) => {
//   const { trip_id, user_id, boat_id, date, advertisement_type = 0 } = request.query;

//   try {
//     if (!trip_id)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "trip_id",
//       });
//     if (!user_id)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "user_id",
//       });
//     if (!boat_id)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "boat_id",
//       });
//     if (!date)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "date",
//       });

//     const CheckUser = await new Promise((resolve, reject) => {
//       const query = `SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
//       connection.query(query, [user_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });

//     const CheckTrip = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT trip_id, max_people FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
//       connection.query(query, [trip_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });
//     if (CheckTrip.length === 0)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msgDataNotFound,
//         key: "trip not found",
//       });

//     const max_people = CheckTrip[0].max_people;

//     const CheckBoat = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT boat_id FROM boat_master WHERE boat_id = ? AND delete_flag = 0";
//       connection.query(query, [boat_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });
//     if (CheckBoat.length === 0)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msgDataNotFound,
//         key: "boat not found",
//       });

//     // Get unavailability for this date and boat
//     const getUnavailability = await new Promise((resolve, reject) => {
//       const query =
//         "SELECT type, from_time, to_time FROM unavailability_master WHERE date = ? AND boat_id = ? AND delete_flag = 0";
//       connection.query(query, [date, boat_id], (err, res) =>
//         err ? reject(err) : resolve(res)
//       );
//     });

//     // If full day unavailable
//     if (getUnavailability.find((u) => u.type == 0)) {
//       return response.status(200).json({
//         success: true,
//         msg: languageMessage.msgDataFound,
//         unavailability_type: 0,
//         slots: [],
//       });
//     }

//     // Get all slots for this trip with booking status
//     const getSlots = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT sm.slot_id, sm.date, sm.start_time, sm.end_time, sm.trip_id,
//                CASE 
//                    WHEN tbsm.trip_booking_slots_id IS NOT NULL AND ? = 0 THEN true 
//                    ELSE false 
//                END AS booking_status
//         FROM slot_master sm
//         LEFT JOIN trip_booking_slots_master tbsm 
//             ON sm.slot_id = tbsm.slot_id 
//             AND sm.trip_id = tbsm.trip_id 
//             AND tbsm.date = ?
//             AND tbsm.delete_flag = 0
//         WHERE sm.trip_id = ? AND sm.delete_flag = 0
//         GROUP BY sm.slot_id
//       `;
//       connection.query(query, [advertisement_type, date, trip_id], (err1, res1) =>
//         err1 ? reject(err1) : resolve(res1)
//       );
//     });

//     // ⚡ NEW LOGIC START: check same boat slots booked in other trips ⚡
//     const sameBoatBookedSlotIds = await new Promise((resolve, reject) => {
//       const sql = `
//         SELECT DISTINCT sm.slot_id, sm.start_time, sm.end_time
//         FROM trip_master tm
//         JOIN slot_master sm ON tm.trip_id = sm.trip_id
//         JOIN trip_booking_slots_master tbsm ON sm.slot_id = tbsm.slot_id AND tbsm.date = ?
//         WHERE tm.boat_id = ? 
//           AND tm.delete_flag = 0 
//           AND sm.delete_flag = 0 
//           AND tbsm.delete_flag = 0
//       `;
//       connection.query(sql, [date, boat_id], (err, res) => {
//         if (err) return reject(err);
//         resolve(res);
//       });
//     });
//     // ⚡ NEW LOGIC END ⚡

//     // Filter out unavailable slots
//     const availableSlots = getSlots.filter((slot) => {
//       const slotStart = slot.start_time;
//       const slotEnd = slot.end_time;

//       // Exclude if overlaps with any type 1 unavailability
//       const isUnavailable = getUnavailability.some((unavail) => {
//         if (unavail.type != 1) return false;
//         const from = unavail.from_time;
//         const to = unavail.to_time;
//         return !(slotEnd <= from || slotStart >= to);
//       });

//       return !isUnavailable;
//     });

//     const today = moment().format("YYYY-MM-DD");
//     const currentTime = moment().add(5, "hours").add(30, "minutes");
//     const requestedDate = moment(date).format("YYYY-MM-DD");

//     const futureSlots = availableSlots.filter((slot) => {
//       if (requestedDate !== today) return true;
//       const slotStartDateTime = moment(`${today} ${slot.start_time}`, "YYYY-MM-DD HH:mm:ss");
//       return slotStartDateTime.isAfter(currentTime);
//     });

//     const formattedSlots = await Promise.all(
//       futureSlots.map(async (slot) => {
//         const bookedCount = await new Promise((resolve, reject) => {
//           const sql = `
//             SELECT SUM(tbm.ticket_count) AS booked_tickets
//             FROM trip_booking_master tbm
//             JOIN trip_booking_slots_master tbsm 
//                 ON tbm.trip_booking_id = tbsm.trip_booking_id
//             WHERE tbm.trip_id = ? AND tbsm.date = ? 
//               AND tbsm.slot_id = ? AND tbm.delete_flag = 0
//           `;
//           connection.query(sql, [trip_id, date, slot.slot_id], (err, res) => {
//             if (err) return reject(err);
//             resolve(res[0].booked_tickets || 0);
//           });
//         });

//         const availableTickets = Math.max(max_people - bookedCount, 0);

//         // ⚡ Check overlap with same boat booked slots ⚡
//         const hasOverlap = sameBoatBookedSlotIds.some((b) => {
//           return (
//             (slot.start_time < b.end_time && slot.end_time > b.start_time) // time overlap
//           );
//         });

//         return {
//           slot_id: slot.slot_id,
//           trip_id: slot.trip_id,
//           date: slot.date,
//           start_time_formated: slot.start_time,
//           start_time: moment(slot.start_time, "HH:mm:ss").format("hh:mm A"),
//           end_time_formated: slot.end_time,
//           end_time: moment(slot.end_time, "HH:mm:ss").format("hh:mm A"),
//           booking_status: !!slot.booking_status || hasOverlap, // ⚡ apply extra condition
//           available_ticket_count: availableTickets,
//         };
//       })
//     );

//     return response.status(200).json({
//       success: true,
//       msg: languageMessage.msgDataFound,
//       unavailability_type: 1,
//       slots: formattedSlots,
//     });
//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//     });
//   }
// };


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./server/uploads");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });
const fileUpload = async (request, response) => {
  const image = request.file ? request.file : null;

  if (!image) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "image",
    });
  }

  try {
    // Get the path of the uploaded image
    const imagePath = `https://aventra-co.com/app/server/uploads/${image.filename}`;

    return response.status(200).json({
      success: true,
      msg: languageMessage.ImageUploaded,
      image_path: imagePath,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};


const checkCouponDiscount = async (request, response) => {
  const { user_id, coupon_code, trip_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!coupon_code) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "coupon_code",
      });
    }
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
      connection.query(query, [user_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });
    if (CheckUser.length === 0)
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    if (CheckUser[0].active_flag === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });

    const CheckTrip = await new Promise((resolve, reject) => {
      const query =
        "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
      connection.query(query, [trip_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });
    if (CheckTrip.length === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "trip not found",
      });

    // Check coupon
    const checkCouponCode = await new Promise((resolve, reject) => {
      const checkCoupon =
        "SELECT coupon_id, coupon_code, start_date, end_date FROM coupon_master WHERE coupon_code = ? AND (trip_id = 0 OR trip_id = ?) AND delete_flag = 0";
      connection.query(checkCoupon, [coupon_code, trip_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (checkCouponCode.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.couponNotApplicable });
    }

    const end_date = moment(checkCouponCode[0].end_date).format("YYYY-MM-DD");
    const todayDate = new Date().toISOString().split("T")[0];

    // return response.status(200).json({ success: false, msg: languageMessage.couponNotFound, end_date, todayDate });
    if (todayDate > end_date) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.couponExpired });
    }

    // Check if trip has a discount
    const checkDiscount = await new Promise((resolve, reject) => {
      const check =
        "SELECT trip_id, coupon_discount FROM trip_master WHERE trip_id = ? AND delete_flag = 0 AND coupon_discount > 0";
      connection.query(check, [trip_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (checkDiscount.length === 0) {
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.couponNotApplicable });
    }

    // Valid coupon
    return response.status(200).json({
      success: true,
      msg: languageMessage.couponValid,
      discount: checkDiscount[0].coupon_discount,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

// const checkPropertyCouponDiscount = async (request, response) => {
//   const { user_id, coupon_code, property_ad_id } = request.query;

//   try {

//     /* ---------------- REQUIRED FIELD CHECK ---------------- */

//     if (!user_id) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "user_id",
//       });
//     }

//     if (!coupon_code) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "coupon_code",
//       });
//     }

//     if (!property_ad_id) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msg_empty_param,
//         key: "property_ad_id",
//       });
//     }

//     /* ---------------- CHECK USER ---------------- */

//     const CheckUser = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT user_id, active_flag 
//         FROM user_master 
//         WHERE user_id = ? 
//         AND delete_flag = 0 
//         AND user_type = 1`;
//       connection.query(query, [user_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });

//     if (CheckUser.length === 0)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msgUserNotFound,
//       });

//     if (CheckUser[0].active_flag === 0)
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.accountdeactivated,
//         active_status: 0,
//       });

//     /* ---------------- CHECK PROPERTY ---------------- */

//     const CheckProperty = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT property_ad_id, coupon_discount
//         FROM property_advertisement_master 
//         WHERE property_ad_id = ? 
//         AND delete_flag = 0`;
//       connection.query(query, [property_ad_id], (error, result) =>
//         error ? reject(error) : resolve(result)
//       );
//     });

//     if (CheckProperty.length === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.msgDataNotFound,
//         key: "property not found",
//       });
//     }

//     /* ---------------- CHECK COUPON ---------------- */

//     const checkCouponCode = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT coupon_id, coupon_code, start_date, end_date 
//         FROM coupon_master 
//         WHERE coupon_code = ?
//         AND (trip_id = 0 OR trip_id = ?)
//         AND delete_flag = 0`;
//       connection.query(query, [coupon_code, property_ad_id], (err, res) =>
//         err ? reject(err) : resolve(res)
//       );
//     });

//     if (checkCouponCode.length === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.couponNotApplicableProperty,
//       });
//     }

//     const moment = require("moment");

//     const start_date = moment(checkCouponCode[0].start_date).format("YYYY-MM-DD");
//     const end_date = moment(checkCouponCode[0].end_date).format("YYYY-MM-DD");
//     const todayDate = moment().format("YYYY-MM-DD");

//     /* ---------------- DATE VALIDATION ---------------- */

//     if (todayDate < start_date) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.couponNotStarted || "Coupon not started yet",
//       });
//     }

//     if (todayDate > end_date) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.couponExpired,
//       });
//     }

//     /* ---------------- CHECK PROPERTY HAS DISCOUNT ---------------- */

//     if (!CheckProperty[0].coupon_discount || CheckProperty[0].coupon_discount <= 0) {
//       return response.status(200).json({
//         success: false,
//         msg: languageMessage.couponNotApplicable,
//       });
//     }

//     /* ---------------- SUCCESS ---------------- */

//     return response.status(200).json({
//       success: true,
//       msg: languageMessage.couponValid,
//       discount: CheckProperty[0].coupon_discount,
//     });

//   } catch (error) {

//     return response.status(200).json({
//       success: false,
//       msg: languageMessage.internalServerError,
//       error: error.message,
//     });

//   }
// }

const checkPropertyCouponDiscount = async (request, response) => {
  const { user_id, coupon_code, property_ad_id } = request.query;

  try {

    /* ---------------- REQUIRED FIELD CHECK ---------------- */

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!coupon_code) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "coupon_code",
      });
    }

    if (!property_ad_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_ad_id",
      });
    }

    /* ---------------- CHECK USER ---------------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag 
        FROM user_master 
        WHERE user_id = ? 
        AND delete_flag = 0 
        AND user_type = 1`;
      connection.query(query, [user_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });

    if (CheckUser.length === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });

    if (CheckUser[0].active_flag === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });

    /* ---------------- CHECK PROPERTY ---------------- */

    const CheckProperty = await new Promise((resolve, reject) => {
      const query = `
        SELECT property_ad_id, coupon_discount, coupon_code, start_date, end_date
        FROM property_advertisement_master 
        WHERE property_ad_id = ? 
        AND delete_flag = 0`;
      connection.query(query, [property_ad_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });

    if (CheckProperty.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "property not found",
      });
    }

    const propertyData = CheckProperty[0];

    /* =========================================================
       1️⃣ CHECK GLOBAL COUPON (EXISTING LOGIC)
    ========================================================= */

    const checkCouponCode = await new Promise((resolve, reject) => {
      const query = `
        SELECT coupon_id, coupon_code, start_date, end_date 
        FROM coupon_master 
        WHERE coupon_code = ?
        AND (trip_id = 0 OR trip_id = ?)
        AND delete_flag = 0`;
      connection.query(query, [coupon_code, property_ad_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    const moment = require("moment");
    const todayDate = moment().format("YYYY-MM-DD");

    if (checkCouponCode.length > 0) {

      const start_date = moment(checkCouponCode[0].start_date).format("YYYY-MM-DD");
      const end_date = moment(checkCouponCode[0].end_date).format("YYYY-MM-DD");

      if (todayDate < start_date) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.couponNotStarted || "Coupon not started yet",
        });
      }

      if (todayDate > end_date) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.couponExpired,
        });
      }

      if (!propertyData.coupon_discount || propertyData.coupon_discount <= 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.couponNotApplicable,
        });
      }

      return response.status(200).json({
        success: true,
        msg: languageMessage.couponValid,
        discount: propertyData.coupon_discount,
      });
    }

    /* =========================================================
       2️⃣ NEW: CHECK PROPERTY LEVEL COUPON
    ========================================================= */

    if (
      propertyData.coupon_code &&
      propertyData.coupon_code === coupon_code
    ) {

      const start_date = moment(propertyData.start_date).format("YYYY-MM-DD");
      const end_date = moment(propertyData.end_date).format("YYYY-MM-DD");

      if (todayDate < start_date) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.couponNotStarted || "Coupon not started yet",
        });
      }

      if (todayDate > end_date) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.couponExpired,
        });
      }

      if (!propertyData.coupon_discount || propertyData.coupon_discount <= 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.couponNotApplicable,
        });
      }

      return response.status(200).json({
        success: true,
        msg: languageMessage.couponValid,
        discount: propertyData.coupon_discount,
      });
    }

    /* ---------------- NOT FOUND ---------------- */

    return response.status(200).json({
      success: false,
      msg: languageMessage.couponNotApplicableProperty,
    });

  } catch (error) {

    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });

  }
}

const getAdminNumber = async (request, response) => {
  try {
    let query =
      "SELECT mobile FROM user_master WHERE user_type = 0 AND delete_flag = 0";
    connection.query(query, (error, result) => {
      if (error) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: error.message,
        });
      } else {
        if (result.length > 0) {
          return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            admin_number: result[0].mobile,
          });
        } else {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.msgDataNotFound });
        }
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

// Chat with other user
const userChatStatus = async (request, response) => {
  const { user_id, other_user_id } = request.body;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!other_user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "other_user_id",
      });
    }
    const checkUserQuery =
      "SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUserQuery, [user_id], async (err, userRes) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (userRes.length == 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (userRes[0].active_flag == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_flag: 0,
        });
      }
      const checkOtherUser =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0";
      connection.query(checkOtherUser, [other_user_id], async (err1, res1) => {
        if (err1) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err1.message,
          });
        }
        if (res1.length == 0) {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.msgUserNotFound });
        }
        if (res1[0].active_flag == 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.accountdeactivated,
            active_flag: 0,
          });
        }
        const check =
          "SELECT * FROM chat_status_master WHERE user_id = ? AND delete_flag = 0";
        connection.query(check, [user_id], async (err2, res2) => {
          if (err2) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err2.message,
            });
          }
          if (res2.length > 0) {
            const update =
              "UPDATE chat_status_master SET other_user_id = ?, updatetime = NOW() WHERE user_id = ? AND delete_flag= 0";
            connection.query(
              update,
              [other_user_id, user_id],
              async (updateErr, updateRes) => {
                if (updateErr) {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: err1.message,
                  });
                }
                if (updateRes.affectedRows > 0) {
                  return response
                    .status(200)
                    .json({ success: true, msg: languageMessage.msgDataFound });
                }
              }
            );
          } else {
            const insert =
              "INSERT INTO chat_status_master (user_id, other_user_id, createtime, updatetime) VALUES(?, ?, NOW(), NOW())";
            connection.query(
              insert,
              [user_id, other_user_id],
              async (insertErr, insertRes) => {
                if (insertErr) {
                  return response.status(200).json({
                    success: false,
                    msg: languageMessage.internalServerError,
                    error: insertErr.message,
                  });
                }
                if (insertRes.affectedRows > 0) {
                  return response
                    .status(200)
                    .json({ success: true, msg: languageMessage.msgDataFound });
                }
              }
            );
          }
        });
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

// get user active status
const getActiveStatus = async (request, response) => {
  const { user_id, other_user_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!other_user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "other_user_id",
      });
    }
    const checkUserQuery =
      "SELECT user_id, name, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0";
    connection.query(checkUserQuery, [user_id], async (err, userRes) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }
      if (userRes.length == 0) {
        return response
          .status(200)
          .json({ success: false, msg: languageMessage.msgUserNotFound });
      }
      if (userRes[0].active_flag == 0) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.accountdeactivated,
          active_flag: 0,
        });
      }
      const checkOtherUser =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ?  AND delete_flag = 0";
      connection.query(checkOtherUser, [other_user_id], async (err1, res1) => {
        if (err1) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.internalServerError,
            error: err1.message,
          });
        }
        if (res1.length == 0) {
          return response
            .status(200)
            .json({ success: false, msg: languageMessage.msgUserNotFound });
        }
        if (res1[0].active_flag == 0) {
          return response.status(200).json({
            success: false,
            msg: languageMessage.accountdeactivated,
            active_flag: 0,
          });
        }
        const sql =
          "SELECT chat_status_id FROM chat_status_master WHERE other_user_id =? AND user_id = ? AND delete_flag = 0";
        connection.query(sql, [user_id, other_user_id], async (err2, res2) => {
          if (err2) {
            return response.status(200).json({
              success: false,
              msg: languageMessage.internalServerError,
              error: err2.message,
            });
          }
          let status = res2.length > 0 ? true : false;
          return response.status(200).json({
            success: true,
            msg: languageMessage.msgDataFound,
            status: status,
          });
        });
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

const getAllRatingUser = async (request, response) => {
  const { user_id, trip_id } = request.query;
  try {
    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }
    if (!trip_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1`;
      connection.query(query, [user_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });
    if (CheckUser.length === 0)
      return response
        .status(200)
        .json({ success: false, msg: languageMessage.msgUserNotFound });
    if (CheckUser[0].active_flag === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });

    const CheckTrip = await new Promise((resolve, reject) => {
      const query =
        "SELECT trip_id FROM trip_master WHERE trip_id = ? AND delete_flag = 0";
      connection.query(query, [trip_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });
    if (CheckTrip.length === 0)
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        key: "trip not found",
      });

    const getRatings = await new Promise((resolve, reject) => {
      let query =
        "SELECT um.name, um.f_name, um.l_name, um.image, rrm.total_rating, rrm.review, rrm.createtime FROM rating_review_master rrm JOIN user_master um ON um.user_id = rrm.user_id WHERE rrm.trip_id = ? AND rrm.delete_flag = 0";
      connection.query(query, [trip_id], (err, res) => {
        if (err) {
          reject(err);
        } else {
          resolve(res);
        }
      });
    });

    if (getRatings.length == 0) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataNotFound,
        rating_array: [],
      });
    }

    getRatings.forEach((item) => {
      item.createtime = moment(item.createtime).format("DD MMM YYYY hh:mm A");
    });

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      rating_array: getRatings,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

const getAllPropertyRatingUser = async (request, response) => {
  const { user_id, property_ad_id } = request.query;

  try {

    /* ---------------- VALIDATION ---------------- */

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!property_ad_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_ad_id",
      });
    }

    /* ---------------- CHECK USER ---------------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag 
        FROM user_master 
        WHERE user_id = ? 
        AND delete_flag = 0 
        AND user_type = 1`;

      connection.query(query, [user_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgUserNotFound,
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.accountdeactivated,
        active_status: 0,
      });
    }

    /* ---------------- CHECK PROPERTY ---------------- */

    const CheckProperty = await new Promise((resolve, reject) => {
      const query = `
        SELECT property_ad_id 
        FROM property_advertisement_master 
        WHERE property_ad_id = ? 
        AND delete_flag = 0`;

      connection.query(query, [property_ad_id], (error, result) =>
        error ? reject(error) : resolve(result)
      );
    });

    if (CheckProperty.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Property not found", "العقار غير موجود"],
      });
    }

    /* ---------------- GET RATINGS ---------------- */

    const getRatings = await new Promise((resolve, reject) => {

      const query = `
        SELECT 
          um.name,
          um.f_name,
          um.l_name,
          um.image,

          rrm.total_rating,
          rrm.clean,
          rrm.arrangements,
          rrm.review,
          rrm.createtime

        FROM rating_review_master rrm

        JOIN user_master um 
          ON um.user_id = rrm.user_id

        WHERE rrm.trip_id = ?      /* property_ad_id stored here */
        AND rrm.entity_type = 1    /* property */
        AND rrm.delete_flag = 0
      `;

      connection.query(query, [property_ad_id], (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });

    });

    if (getRatings.length === 0) {
      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataNotFound,
        rating_array: [],
      });
    }

    /* ---------------- FORMAT ---------------- */

    getRatings.forEach((item) => {
      item.createtime = moment(item.createtime).format("DD MMM YYYY hh:mm A");
    });

    /* ---------------- RESPONSE ---------------- */

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      rating_array: getRatings,
    });

  } catch (error) {

    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });

  }
}

const getTripStatus = async (request, response) => {
  const { trip_booking_id } = request.query;
  try {
    if (!trip_booking_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "trip_booking_id",
      });
    }

    const getTrip = await new Promise((resolve, reject) => {
      let query =
        "SELECT trip_status FROM trip_booking_master WHERE trip_booking_id = ? AND delete_flag = 0";
      connection.query(query, [trip_booking_id], (err, results) => {
        if (err) {
          reject(err);
        } else {
          resolve(results);
        }
      });
    });

    if (getTrip.length == 0) {
      return response
        .status(200)
        .json({ success: true, msg: languageMessage.msgDataNotFound });
    }

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      trip_status: getTrip[0].trip_status,
    });
  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
};

const paymentHideShow = async (request, response) => {
  try {
    let sql = "SELECT payment_id, payment_status FROM payment_master WHERE delete_flag = 0";
    connection.query(sql, (err, res) => {
      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      return response.status(200).json({ success: true, msg: languageMessage.msgDataFound, payment_data: res[0] });
    })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}


const getAllBoatAdvertisements = async (request, response) => {
  try {

    const { user_id, activity_id } = request.query;

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id"
      });
    }

    /* ---------- USER CHECK ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag 
        FROM user_master 
        WHERE user_id = ? 
        AND delete_flag = 0 
        AND user_type = 1
      `;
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

    /* ---------- MAIN QUERY ---------- */

    const query = `
SELECT 
  tm.trip_id,
  tm.trip_image,
  tm.trip_name_english,
  tm.trip_name_arabic,
  tm.trip_name_french,
  tm.trip_name_italian,
  tm.trip_name_korean,
  tm.max_people,
  tm.price_per_hour,
  tm.latitude,
  tm.longitude,
  tm.trip_type_id,
  tm.advertisement_type,

  cim.city_id,
  cim.city_name,
  cim.city_name_arabic,

  bm.boat_id,
  bm.boat_name_english,
  bm.boat_name_arabic,
  bm.boat_name_french,
  bm.boat_name_italian,
  bm.boat_name_korean,

  dm.destination_id,
  dm.destination_english,
  dm.destination_arabic,

  tim.trip_image_id,
  tim.image AS image_path,

  IF(fm.favourite_id IS NULL,0,1) AS favourite_status,
  IFNULL(rr.avg_rating,0.0) AS rating

FROM trip_master tm

LEFT JOIN boat_master bm 
  ON tm.boat_id = bm.boat_id

LEFT JOIN destination_master dm 
  ON tm.destination_id = dm.destination_id

LEFT JOIN trip_image_master tim
  ON tm.trip_id = tim.trip_id

LEFT JOIN favourite_master fm
  ON fm.trip_id = tm.trip_id
  AND fm.user_id = ?
  AND fm.entity_type = 0
  AND fm.delete_flag = 0

LEFT JOIN (
    SELECT 
        trip_id,
        ROUND(AVG(total_rating),1) AS avg_rating
    FROM rating_review_master
    WHERE delete_flag = 0
    AND entity_type = 0
    GROUP BY trip_id
) rr ON rr.trip_id = tm.trip_id

LEFT JOIN city_master AS cim ON tm.city_id = cim.city_id

WHERE tm.delete_flag = 0
AND ( ? = 0 OR FIND_IN_SET(?, REPLACE(tm.trip_type_id,' ','')) )

ORDER BY tm.trip_id DESC
`;

    connection.query(query, [user_id, activity_id, activity_id], (error, results) => {

      if (error) {
        return response.status(200).json({
          success: false,
          msg: error.message
        });
      }

      if (results.length === 0) {
        return response.status(200).json({
          success: true,
          msg: "No boat advertisements found",
          data: []
        });
      }

      const adsMap = {};

      results.forEach(row => {

        if (!adsMap[row.trip_id]) {

          adsMap[row.trip_id] = {
            trip_id: row.trip_id,

            trip_image: row.trip_image,

            trip_name: [
              row.trip_name_english,
              row.trip_name_arabic,
              row.trip_name_french,
              row.trip_name_italian,
              row.trip_name_korean
            ],

            price_per_hour: row.price_per_hour,
            max_people: row.max_people,

            boat_id: row.boat_id,

            boat_name: [
              row.boat_name_english,
              row.boat_name_arabic,
              row.boat_name_french,
              row.boat_name_italian,
              row.boat_name_korean
            ],
            advertisement_type:row.advertisement_type,
            city_name :[row.city_name,row.city_name_arabic],

            destination_id: row.destination_id,

            destination_name: [
              row.destination_english,
              row.destination_arabic
            ],

            latitude: row.latitude,
            longitude: row.longitude,

            favourite_status: row.favourite_status,
            rating: parseFloat(row.rating),

            images: []
          };
        }

        /* ---------- IMAGES ---------- */

        if (row.trip_image_id) {

          const exists = adsMap[row.trip_id].images
            .some(img => img.trip_image_id === row.trip_image_id);

          if (!exists) {
            adsMap[row.trip_id].images.push({
              trip_image_id: row.trip_image_id,
              image_path: row.image_path
            });
          }
        }

      });

      return response.status(200).json({
        success: true,
        msg: "Boat advertisements fetched successfully",
        data: Object.values(adsMap)
      });

    });

  } catch (error) {

    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message
    });

  }
}



const getAllAdvertisements = async (request, response) => {
  try {

    const { user_id, property_type_id } = request.query;

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id"
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? 
                     AND delete_flag = 0 
                     AND user_type = 1`;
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

    const query = `
SELECT 
  pam.*,
  pim.property_image_id,
  pim.image_path,
  pim.is_cover,
  prm.property_name_english,
  prm.property_name_arabic,
  prm.property_type,
  pt.property_type_name,
  pt.property_type_name_arabic,
  pt.vector_image,
          pt.property_type_image,
  co.country_name,
  co.country_name_arabic,
  c.city_name,
  c.city_name_arabic,
  am.amenity_id,
  am.amenity_name,

  IF(fm.favourite_id IS NULL,0,1) AS favourite_status,
  IFNULL(rr.avg_rating,0.0) AS rating

FROM property_advertisement_master pam

LEFT JOIN property_image_master pim 
  ON pam.property_ad_id = pim.property_ad_id

LEFT JOIN property_advertisement_amenity paa
  ON pam.property_ad_id = paa.property_ad_id

LEFT JOIN amenity_master am
  ON paa.amenity_id = am.amenity_id
  AND am.delete_flag = 0
  AND am.status = 1

LEFT JOIN property_master prm
  ON prm.property_id = pam.property_id

LEFT JOIN property_type_master pt
  ON pt.property_type_id = prm.property_type

LEFT JOIN country_master co 
  ON co.country_id = pam.country_id

LEFT JOIN city_master c
  ON c.city_id = pam.city_id

LEFT JOIN favourite_master fm
  ON fm.trip_id = pam.property_ad_id
  AND fm.user_id = ?
  AND fm.entity_type = 1
  AND fm.delete_flag = 0

LEFT JOIN (
    SELECT 
        trip_id,
        ROUND(AVG(total_rating),1) AS avg_rating
    FROM rating_review_master
    WHERE delete_flag = 0
    AND entity_type = 1
    GROUP BY trip_id
) rr ON rr.trip_id = pam.property_ad_id

WHERE pam.delete_flag = 0
AND ( ? = 0 OR prm.property_type = ? )

ORDER BY pam.property_ad_id DESC
`

    connection.query(query, [user_id, property_type_id, property_type_id], (error, results) => {

      if (error) {
        return response.status(200).json({
          success: false,
          msg: error.message
        });
      }

      if (results.length === 0) {
        return response.status(200).json({
          success: true,
          msg: "No advertisements found",
          data: []
        });
      }

      const adsMap = {};

      results.forEach(row => {

        // --------- STARTING PRICE ---------
        let priceOptions = [];

        if (row.one_day_active == 1 && row.one_day_price > 0)
          priceOptions.push(row.one_day_price);

        if (row.weekday_active == 1 && row.weekday_price > 0)
          priceOptions.push(row.weekday_price);

        if (row.weekend_active == 1 && row.weekend_price > 0)
          priceOptions.push(row.weekend_price);

        if (row.full_week_active == 1 && row.full_week_price > 0)
          priceOptions.push(row.full_week_price);

        let starting_price = priceOptions.length ? Math.min(...priceOptions) : 0;

        if (!adsMap[row.property_ad_id]) {

          adsMap[row.property_ad_id] = {
            property_ad_id: row.property_ad_id,
            property_id: row.property_id,
            user_id: row.user_id,
            random_booking_id: row.random_booking_id,

            guard_name_english: row.guard_name_english,
            guard_name_arabic: row.guard_name_arabic,
            guard_number: row.guard_number,
            gender: row.gender,

            property_type_name: [row.property_type_name, row.property_type_name_arabic],
            vector_image: row.vector_image,
        property_type_image: row.property_type_image,

            property_name_english: row.property_name_english,
            property_name_arabic: [row.property_name_english, row.property_name_arabic],

            country_id: row.country_id,
            city_id: row.city_id,

            country_name: [row.country_name, row.country_name_arabic],
            city_name: [row.city_name, row.city_name_arabic],

            destination_id: row.destination_id,

            address: row.address,
            latitude: row.latitude,
            longitude: row.longitude,

            max_adult: row.max_adult,
            max_child: row.max_child,

            description_english: row.description_english,
            description_arabic: row.description_arabic,
            description_french: row.description_french,
            description_italian: row.description_italian,
            description_korean: row.description_korean,

            starting_price: starting_price,

            one_day_price: row.one_day_price,
            one_day_active: row.one_day_active,
            weekday_price: row.weekday_price,
            weekday_active: row.weekday_active,
            weekend_price: row.weekend_price,
            weekend_active: row.weekend_active,
            full_week_price: row.full_week_price,
            full_week_active: row.full_week_active,

            active_label: "0 = Inactive(check box not selected), 1=active(check box selected)",

            discount_percentage: row.discount_percentage,
            coupon_code: row.coupon_code,
            coupon_discount: row.coupon_discount,
            free_cancel_days: row.free_cancel_days,
            pet_friendly: row.pet_friendly,
            pet_friendly_label: "0 = no, 1 = yes",

            /* ✅ UPDATED */
            favourite_status: row.favourite_status,
            rating: parseFloat(row.rating),

            images: [],
            cover_image: null,

            amenities: [],
            amenity_names_string: ""
          };
        }

        // --------- IMAGES ---------
        if (row.property_image_id) {

          const imageExists = adsMap[row.property_ad_id].images
            .some(img => img.property_image_id === row.property_image_id);

          if (!imageExists) {

            const imageObj = {
              property_image_id: row.property_image_id,
              image_path: row.image_path,
              is_cover: row.is_cover
            };

            adsMap[row.property_ad_id].images.push(imageObj);

            if (row.is_cover == 1) {
              adsMap[row.property_ad_id].cover_image = row.image_path;
            }
          }
        }

        // --------- AMENITIES ---------
        if (row.amenity_id) {

          const exists = adsMap[row.property_ad_id].amenities
            .some(a => a.id === row.amenity_id);

          if (!exists) {
            adsMap[row.property_ad_id].amenities.push({
              id: row.amenity_id,
              name: row.amenity_name
            });
          }
        }

      });

      // --------- AMENITY STRING ---------
      Object.values(adsMap).forEach(ad => {
        ad.amenity_names_string = ad.amenities.map(a => a.name).join(", ");
      });

      return response.status(200).json({
        success: true,
        msg: "Owner advertisements fetched successfully",
        data: Object.values(adsMap)
      });

    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message
    });
  }
}



const ViewPropertyAdvertisement = async (request, response) => {
  try {

    const { user_id, property_ad_id } = request.query;

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id"
      });
    }

    if (!property_ad_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_ad_id"
      });
    }

    const moment = require("moment");

    /* ---------- USER CHECK ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `SELECT user_id, active_flag 
                     FROM user_master 
                     WHERE user_id = ? 
                     AND delete_flag = 0 
                     AND user_type = 1`;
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

    /* ---------- MAIN QUERY ---------- */

    const query = `
      SELECT 
        pam.*,
        pim.property_image_id,
        pim.image_path,
        pim.is_cover,

        prm.property_name_english,
        prm.property_name_arabic,
        prm.pool,
        prm.outdoor_seating,
        prm.no_of_washroom,
        prm.no_of_halls,
        prm.no_of_rooms,
        prm.property_address,
        prm.property_type,

        pt.property_type_name,
        pt.property_type_name_arabic,
        pt.vector_image,
          pt.property_type_image,

        co.country_name,
        co.country_name_arabic,
        c.city_name,
        c.city_name_arabic,

        am.amenity_id,
        am.amenity_name,
        am.amenity_icon

      FROM property_advertisement_master pam

      LEFT JOIN property_image_master pim 
        ON pam.property_ad_id = pim.property_ad_id AND pim.delete_flag = 0

      LEFT JOIN property_advertisement_amenity paa
        ON pam.property_ad_id = paa.property_ad_id

      LEFT JOIN amenity_master am
        ON paa.amenity_id = am.amenity_id
        AND am.delete_flag = 0
        AND am.status = 1

      LEFT JOIN property_master prm
        ON prm.property_id = pam.property_id

      LEFT JOIN property_type_master pt
        ON pt.property_type_id = prm.property_type

      LEFT JOIN country_master co 
        ON co.country_id = pam.country_id

      LEFT JOIN city_master c
        ON c.city_id = pam.city_id

      WHERE pam.property_ad_id = ?
      AND pam.delete_flag = 0
    `;

    connection.query(query, [property_ad_id], async (error, results) => {

      if (error) {
        return response.status(200).json({
          success: false,
          msg: error.message
        });
      }

      if (results.length === 0) {
        return response.status(200).json({
          success: false,
          msg: ["Advertisement not found", ""]
        });
      }

      const row = results[0];

      /* ---------- STARTING PRICE ---------- */

      let priceOptions = [];

      if (row.one_day_active == 1 && row.one_day_price > 0)
        priceOptions.push(row.one_day_price);

      if (row.weekday_active == 1 && row.weekday_price > 0)
        priceOptions.push(row.weekday_price);

      if (row.weekend_active == 1 && row.weekend_price > 0)
        priceOptions.push(row.weekend_price);

      if (row.full_week_active == 1 && row.full_week_price > 0)
        priceOptions.push(row.full_week_price);

      const starting_price = priceOptions.length ? Math.min(...priceOptions) : 0;

      /* ---------- RESPONSE ---------- */

      const adData = {
        property_ad_id: row.property_ad_id,
        property_id: row.property_id,
        user_id: row.user_id,
        random_booking_id: row.random_booking_id,

        guard_name_english: row.guard_name_english,
        guard_name_arabic: row.guard_name_arabic,
        guard_number: row.guard_number,
        gender: row.gender,

        property_type_name: [row.property_type_name, row.property_type_name_arabic],
        vector_image: row.vector_image,
        property_type_image: row.property_type_image,

        pool: row.pool,
        outdoor_seating: row.outdoor_seating,
        no_of_washroom: row.no_of_washroom,
        no_of_halls: row.no_of_halls,
        no_of_rooms: row.no_of_rooms,
        property_address: row.property_address,
        property_type: row.property_type,

        property_name_english: row.property_name_english,
        property_name_arabic: row.property_name_arabic,

        country_id: row.country_id,
        city_id: row.city_id,

        country_name: [row.country_name, row.country_name_arabic],
        city_name: [row.city_name, row.city_name_arabic],

        destination_id: row.destination_id,

        address: row.address,
        latitude: row.latitude,
        longitude: row.longitude,

        max_adult: row.max_adult,
        max_child: row.max_child,

        description_english: row.description_english,
        description_arabic: row.description_arabic,
        description_french: row.description_french,
        description_italian: row.description_italian,
        description_korean: row.description_korean,

        one_day_price: row.one_day_price,
        one_day_active: row.one_day_active,
        weekday_price: row.weekday_price,
        weekday_active: row.weekday_active,
        weekend_price: row.weekend_price,
        weekend_active: row.weekend_active,
        full_week_price: row.full_week_price,
        full_week_active: row.full_week_active,

        discount_percentage: row.discount_percentage,
        coupon_code: row.coupon_code,
        coupon_discount: row.coupon_discount,

        start_date: row.start_date || null,
        end_date: row.end_date || null,

        free_cancel_days: row.free_cancel_days,
        pet_friendly: row.pet_friendly,

        starting_price,
        favourite_status: 0,
        rating: 0,

        images: [],
        property_images: [],
        cover_image: null,

        amenities: [],
        amenity_names_string: "",

        unavailable_dates: [],
        unavailable_hours: []
      };

      /* ---------- IMAGES & AMENITIES ---------- */

      results.forEach(r => {

        if (r.property_image_id) {
          const exists = adData.property_images
            .some(img => img.property_image_id === r.property_image_id);

          if (!exists) {

            const imageObj = {
              property_image_id: r.property_image_id,
              image_path: r.image_path,
              is_cover: r.is_cover
            };

            if (r.is_cover == 1) {
              adData.cover_image = r.image_path;
            }

            if (r.is_cover == 0) {
              adData.images.push(imageObj);
            }

            adData.property_images.push(imageObj);
          }
        }

        if (r.amenity_id) {
          const exists = adData.amenities
            .some(a => a.id === r.amenity_id);

          if (!exists) {
            adData.amenities.push({
              id: r.amenity_id,
              name: r.amenity_name,
              amenity_icon: r.amenity_icon
            });
          }
        }

      });

      adData.amenity_names_string =
        adData.amenities.map(a => a.name).join(", ");

      /* ---------- FAV + RATING ---------- */

      const extraData = await new Promise((resolve, reject) => {
        const sql = `
          SELECT 
            IF(fm.favourite_id IS NULL,0,1) AS favourite_status,
            IFNULL(rr.avg_rating,0.0) AS rating
          FROM property_advertisement_master pam

          LEFT JOIN favourite_master fm
            ON fm.trip_id = pam.property_ad_id
            AND fm.user_id = ?
            AND fm.entity_type = 1
            AND fm.delete_flag = 0

          LEFT JOIN (
            SELECT 
              trip_id,
              ROUND(AVG(total_rating),1) AS avg_rating
            FROM rating_review_master
            WHERE delete_flag = 0
            AND entity_type = 1
            GROUP BY trip_id
          ) rr ON rr.trip_id = pam.property_ad_id

          WHERE pam.property_ad_id = ?
        `;

        connection.query(sql, [user_id, property_ad_id], (err, res) => {
          if (err) reject(err);
          else resolve(res[0] || {});
        });
      });

      adData.favourite_status = extraData.favourite_status || 0;
      adData.rating = parseFloat(extraData.rating) || 0;

      /* ---------- UNAVAILABLE DATES ---------- */

      try {

        // manual blocked dates
        const manualDates = await new Promise((resolve, reject) => {
          connection.query(
            `SELECT date FROM unavailability_master 
             WHERE property_id = ? 
             AND entity_type = 1 
             AND delete_flag = 0 
             AND type = 0`,
            [row.property_id],
            (err, res) => err ? reject(err) : resolve(res || [])
          );
        });

        adData.unavailable_dates = manualDates
          .map(r => r.date ? moment(r.date).format("YYYY-MM-DD") : null)
          .filter(Boolean);

        // bookings (range based)
        const bookingRows = await new Promise((resolve, reject) => {
          connection.query(
            `SELECT checkin_date, checkout_date 
             FROM property_booking_master 
             WHERE property_ad_id = ? 
             AND booking_status IN (0,1)`,
            [property_ad_id],
            (err, res) => err ? reject(err) : resolve(res || [])
          );
        });

        bookingRows.forEach(b => {
          let start = moment(b.checkin_date);
          let end = moment(b.checkout_date);

          while (start.isBefore(end)) {
            adData.unavailable_dates.push(start.format("YYYY-MM-DD"));
            start.add(1, "day");
          }
        });

        // remove duplicates
        adData.unavailable_dates = [...new Set(adData.unavailable_dates)];

      } catch (e) {
        console.error("Unavailability error:", e.message);
      }

      return response.status(200).json({
        success: true,
        msg: "Advertisement fetched successfully",
        data: adData
      });

    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message
    });
  }
}


// const propertyBooking = async (request, response) => {
//   try {

//     const {
//       property_ad_id,
//       user_id,
//       checkin_date,
//       checkout_date,
//       pricing_type,
//       total_amount,
//       max_adult,
//       max_child,
//       coupon_code,
//       discount_percentage,
//       coupon_discount
//     } = request.body;

//     const moment = require("moment");

//     /* ---------------- REQUIRED FIELD CHECK ---------------- */

//     if (!property_ad_id)
//       return response.status(200).json({
//         success: false,
//         msg: ["Property id is required", "معرف العقار مطلوب"],
//         key: "property_ad_id"
//       });

//     if (!user_id)
//       return response.status(200).json({
//         success: false,
//         msg: ["User id is required", "معرف المستخدم مطلوب"],
//         key: "user_id"
//       });

//     if (!checkin_date || !checkout_date)
//       return response.status(200).json({
//         success: false,
//         msg: ["Checkin & Checkout required", "تاريخ الدخول والخروج مطلوب"],
//       });

//     if (!total_amount)
//       return response.status(200).json({
//         success: false,
//         msg: ["Total amount is required", "المبلغ الإجمالي مطلوب"],
//       });

//     /* ---------------- CHECK USER ---------------- */

//     const CheckUser = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT user_id, active_flag, name
//         FROM user_master 
//         WHERE user_id = ? 
//         AND delete_flag = 0 
//         AND user_type = 1`;
//       connection.query(query, [user_id], (err, res) =>
//         err ? reject(err) : resolve(res)
//       );
//     });

//     if (CheckUser.length === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: ["User not found", "المستخدم غير موجود"]
//       });
//     }

//     if (CheckUser[0].active_flag === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: ["Account is deactivated", "تم تعطيل الحساب"],
//         active_status: 0
//       });
//     }

//     const userName = CheckUser[0].name;

//     /* ---------------- CHECK PROPERTY ---------------- */

//     const CheckAd = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT property_ad_id, property_id, user_id
//         FROM property_advertisement_master
//         WHERE property_ad_id = ?
//         AND delete_flag = 0`;
//       connection.query(query, [property_ad_id], (err, res) =>
//         err ? reject(err) : resolve(res)
//       );
//     });

//     if (CheckAd.length === 0) {
//       return response.status(200).json({
//         success: false,
//         msg: ["Property not found", "العقار غير موجود"]
//       });
//     }

//     const ad = CheckAd[0];
//     const ownerId = ad.user_id;

//     /* ---------------- DATE RANGE ARRAY ---------------- */

//     let start = moment(checkin_date);
//     let end = moment(checkout_date);

//     if (!start.isBefore(end)) {
//       return response.status(200).json({
//         success: false,
//         msg: ["Invalid date range", "نطاق التاريخ غير صالح"]
//       });
//     }

//     let dates = [];
//     while (start.isBefore(end)) {
//       dates.push(start.format("YYYY-MM-DD"));
//       start.add(1, "day");
//     }

//     /* ---------------- CHECK BOOKING OVERLAP ---------------- */

//     const AlreadyBooked = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT property_booking_id 
//         FROM property_booking_master
//         WHERE property_ad_id = ?
//         AND delete_flag = 0
//         AND booking_status != 2
//         AND (
//           (checkin_date < ? AND checkout_date > ?) OR
//           (checkin_date >= ? AND checkin_date < ?)
//         )
//       `;
//       connection.query(query, [
//         property_ad_id,
//         checkout_date,
//         checkin_date,
//         checkin_date,
//         checkout_date
//       ], (err, res) => err ? reject(err) : resolve(res));
//     });

//     if (AlreadyBooked.length > 0) {
//       return response.status(200).json({
//         success: false,
//         msg: ["Property already booked for selected dates", "العقار محجوز بالفعل لهذه التواريخ"]
//       });
//     }

//     /* ---------------- CHECK UNAVAILABILITY ---------------- */

//     const unavailableDates = await new Promise((resolve, reject) => {
//       const query = `
//         SELECT date 
//         FROM unavailability_master
//         WHERE property_id = ?
//         AND entity_type = 2
//         AND delete_flag = 0
//         AND date BETWEEN ? AND ?`;
//       connection.query(query, [
//         ad.property_id,
//         checkin_date,
//         checkout_date
//       ], (err, res) => err ? reject(err) : resolve(res));
//     });

//     if (unavailableDates.length > 0) {
//       return response.status(200).json({
//         success: false,
//         msg: ["Some selected dates are unavailable", "بعض التواريخ غير متاحة"]
//       });
//     }

//     /* ---------------- CALCULATE NIGHTS ---------------- */

//     const total_nights = moment(checkout_date).diff(moment(checkin_date), "days");

//     /* ---------------- GENERATE IDS ---------------- */

//     const booking_random_id = Math.floor(10000000 + Math.random() * 90000000);
//     const transaction_id = "TXN" + Math.floor(10000000 + Math.random() * 90000000);
//     let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");

//     /* ---------------- INSERT BOOKING ---------------- */

//     const insertResult = await new Promise((resolve, reject) => {
//       const query = `
//         INSERT INTO property_booking_master
//         (booking_random_id, property_ad_id, property_id, user_id,
//          pricing_type, checkin_date, checkout_date,
//          total_nights, total_amount,
//          max_adult, max_child,
//          booking_status, payment_status,
//          createtime, updatetime,
//          coupon_code, discount_percentage, coupon_discount, transaction_id)
//         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

//       connection.query(query, [
//         booking_random_id,
//         property_ad_id,
//         ad.property_id,
//         user_id,
//         pricing_type,
//         checkin_date,
//         checkout_date,
//         total_nights,
//         total_amount,
//         max_adult || 0,
//         max_child || 0,
//         0,
//         1,
//         newTime,
//         newTime,
//         coupon_code,
//         discount_percentage,
//         coupon_discount,
//         transaction_id
//       ], (err, res) => err ? reject(err) : resolve(res));
//     });

//     /* ---------------- BLOCK DATES ---------------- */

//     // for (let d of dates) {
//     //   await new Promise((resolve, reject) => {
//     //     const blockQuery = `
//     //       INSERT INTO unavailability_master
//     //       (user_id, date, property_id, entity_type, type,
//     //        from_time, to_time, createtime, updatetime)
//     //       VALUES (?, ?, ?, 2, 0, '00:00:00', '00:00:00', ?, ?)`;

//     //     connection.query(
//     //       blockQuery,
//     //       [ownerId, d, ad.property_id, newTime, newTime],
//     //       (err, res) => err ? reject(err) : resolve(res)
//     //     );
//     //   });
//     // }

// /* ---------------- NOTIFICATIONS ---------------- */

// const action = "property_booking";
// const action_id = insertResult.insertId;
// const title = "New Property Booking";
// const messageOwner = `New booking received from ${userName}`;  // for owner ✅
// const messageUser = `Your booking has been successfully placed`; // for user ✅

// // Notify OWNER — getNotificationArrSingleOwner + oneSignalNotificationSendCallOwner
// await new Promise((resolve) => {
//   getNotificationArrSingleOwner(
//     user_id,    // sender
//     ownerId,    // receiver = owner ✅
//     action, action_id,
//     title, title, title, title, title,
//     messageOwner, messageOwner, messageOwner, messageOwner, messageOwner,
//     {
//       user_id: user_id,
//       other_user_id: ownerId,
//       action_id,
//       action,
//       property_ad_id,
//       booking_id: insertResult.insertId,
//     },
//     async (notification_arr_check) => {
//       let notification_arr_check_new = [notification_arr_check];
//       if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
//         await oneSignalNotificationSendCallOwner(notification_arr_check_new); // owner app ✅
//       }
//       resolve(notification_arr_check);
//     }
//   );
// });

// // Notify USER — getNotificationArrSingle + oneSignalNotificationSendCall
// await new Promise((resolve) => {
//   getNotificationArrSingle(
//     ownerId,    // sender
//     user_id,    // receiver = user ✅
//     action, action_id,
//     title, title, title, title, title,
//     messageUser, messageUser, messageUser, messageUser, messageUser,
//     {
//       user_id: ownerId,
//       other_user_id: user_id,
//       action_id,
//       action,
//       property_ad_id,
//       booking_id: insertResult.insertId,
//     },
//     async (notification_arr_check) => {
//       let notification_arr_check_new = [notification_arr_check];
//       if (notification_arr_check_new && notification_arr_check_new.length !== 0) {
//         await oneSignalNotificationSendCall(notification_arr_check_new); // user app ✅
//       }
//       resolve(notification_arr_check);
//     }
//   );
// })

//     /* ---------------- RESPONSE ---------------- */

//     return response.status(200).json({
//       success: true,
//       msg: ["Property booked successfully", "تم حجز العقار بنجاح"],
//       property_booking_id: insertResult.insertId,
//       booking_random_id
//     });

//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       msg: ["Internal server error", "خطأ في الخادم الداخلي"],
//       error: error.message
//     });
//   }
// }


const propertyBooking = async (request, response) => {
  try {

    const {
      property_ad_id,
      user_id,
      checkin_date,
      checkout_date,
      pricing_type,
      total_amount,
      max_adult,
      max_child,
      coupon_code,
      discount_percentage,
      coupon_discount
    } = request.body;

    const moment = require("moment-timezone"); // ✅ timezone support

    /* ---------------- REQUIRED FIELD CHECK ---------------- */

    if (!property_ad_id)
      return response.status(200).json({
        success: false,
        msg: ["Property id is required", "معرف العقار مطلوب"],
        key: "property_ad_id"
      });

    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: ["User id is required", "معرف المستخدم مطلوب"],
        key: "user_id"
      });

    if (!checkin_date || !checkout_date)
      return response.status(200).json({
        success: false,
        msg: ["Checkin & Checkout required", "تاريخ الدخول والخروج مطلوب"],
      });

    if (!total_amount)
      return response.status(200).json({
        success: false,
        msg: ["Total amount is required", "المبلغ الإجمالي مطلوب"],
      });

    /* ---------------- CHECK USER ---------------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id, active_flag, name
        FROM user_master 
        WHERE user_id = ? 
        AND delete_flag = 0 
        AND user_type = 1`;
      connection.query(query, [user_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["User not found", "المستخدم غير موجود"]
      });
    }

    if (CheckUser[0].active_flag === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Account is deactivated", "تم تعطيل الحساب"],
        active_status: 0
      });
    }

    const userName = CheckUser[0].name;

    /* ---------------- CHECK PROPERTY ---------------- */

    const CheckAd = await new Promise((resolve, reject) => {
      const query = `
        SELECT property_ad_id, property_id, user_id
        FROM property_advertisement_master
        WHERE property_ad_id = ?
        AND delete_flag = 0`;
      connection.query(query, [property_ad_id], (err, res) =>
        err ? reject(err) : resolve(res)
      );
    });

    if (CheckAd.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Property not found", "العقار غير موجود"]
      });
    }

    const ad = CheckAd[0];
    const ownerId = ad.user_id;

    /* ---------------- DATE RANGE ARRAY ---------------- */

    let start = moment(checkin_date);
    let end = moment(checkout_date);

    if (!start.isBefore(end)) {
      return response.status(200).json({
        success: false,
        msg: ["Invalid date range", "نطاق التاريخ غير صالح"]
      });
    }

    let dates = [];
    while (start.isBefore(end)) {
      dates.push(start.format("YYYY-MM-DD"));
      start.add(1, "day");
    }

    /* ---------------- CHECK BOOKING OVERLAP ---------------- */

    const AlreadyBooked = await new Promise((resolve, reject) => {
      const query = `
        SELECT property_booking_id 
        FROM property_booking_master
        WHERE property_ad_id = ?
        AND delete_flag = 0
        AND booking_status != 2
        AND (
          (checkin_date < ? AND checkout_date > ?) OR
          (checkin_date >= ? AND checkin_date < ?)
        )
      `;
      connection.query(query, [
        property_ad_id,
        checkout_date,
        checkin_date,
        checkin_date,
        checkout_date
      ], (err, res) => err ? reject(err) : resolve(res));
    });

    if (AlreadyBooked.length > 0) {
      return response.status(200).json({
        success: false,
        msg: ["Property already booked for selected dates", "العقار محجوز بالفعل لهذه التواريخ"]
      });
    }

    /* ---------------- CHECK UNAVAILABILITY ---------------- */

    const unavailableDates = await new Promise((resolve, reject) => {
      const query = `
        SELECT date 
        FROM unavailability_master
        WHERE property_id = ?
        AND entity_type = 2
        AND delete_flag = 0
        AND date BETWEEN ? AND ?`;
      connection.query(query, [
        ad.property_id,
        checkin_date,
        checkout_date
      ], (err, res) => err ? reject(err) : resolve(res));
    });

    if (unavailableDates.length > 0) {
      return response.status(200).json({
        success: false,
        msg: ["Some selected dates are unavailable", "بعض التواريخ غير متاحة"]
      });
    }

    /* ---------------- CALCULATE NIGHTS ---------------- */

    const total_nights = moment(checkout_date).diff(moment(checkin_date), "days");

    /* ---------------- BOOKING STATUS LOGIC (NEW) ---------------- */

    const nowIndia = moment().tz("Asia/Kolkata");
    const todayIndia = nowIndia.format("YYYY-MM-DD");
    const currentHour = nowIndia.hour();

    let booking_status = 0;

    if (checkin_date === todayIndia && currentHour >= 14) {
      booking_status = 1; // ✅ ongoing
    }

    /* ---------------- GENERATE IDS ---------------- */

    const booking_random_id = Math.floor(10000000 + Math.random() * 90000000);
    const transaction_id = "TXN" + Math.floor(10000000 + Math.random() * 90000000);
    let newTime = moment().add(3, 'hours').format("YYYY-MM-DD HH:mm:ss");

    /* ---------------- INSERT BOOKING ---------------- */

    const insertResult = await new Promise((resolve, reject) => {
      const query = `
        INSERT INTO property_booking_master
        (booking_random_id, property_ad_id, property_id, user_id,
         pricing_type, checkin_date, checkout_date,
         total_nights, total_amount,
         max_adult, max_child,
         booking_status, payment_status,
         createtime, updatetime,
         coupon_code, discount_percentage, coupon_discount, transaction_id)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

      connection.query(query, [
        booking_random_id,
        property_ad_id,
        ad.property_id,
        user_id,
        pricing_type,
        checkin_date,
        checkout_date,
        total_nights,
        total_amount,
        max_adult || 0,
        max_child || 0,
        booking_status, // ✅ UPDATED HERE
        1,
        newTime,
        newTime,
        coupon_code,
        discount_percentage,
        coupon_discount,
        transaction_id
      ], (err, res) => err ? reject(err) : resolve(res));
    });

    /* ---------------- NOTIFICATIONS ---------------- */

    const action = "property_booking";
    const action_id = insertResult.insertId;
    const title = "New Property Booking";
    const messageOwner = `New booking received from ${userName}`;
    const messageUser = `Your booking has been successfully placed`;

    await new Promise((resolve) => {
      getNotificationArrSingleOwner(
        user_id,
        ownerId,
        action, action_id,
        title, title, title, title, title,
        messageOwner, messageOwner, messageOwner, messageOwner, messageOwner,
        {
          user_id,
          other_user_id: ownerId,
          action_id,
          action,
          property_ad_id,
          booking_id: insertResult.insertId,
        },
        async (arr) => {
          await oneSignalNotificationSendCallOwner([arr]);
          resolve();
        }
      );
    });

    await new Promise((resolve) => {
      getNotificationArrSingle(
        ownerId,
        user_id,
        action, action_id,
        title, title, title, title, title,
        messageUser, messageUser, messageUser, messageUser, messageUser,
        {
          user_id: ownerId,
          other_user_id: user_id,
          action_id,
          action,
          property_ad_id,
          booking_id: insertResult.insertId,
        },
        async (arr) => {
          await oneSignalNotificationSendCall([arr]);
          resolve();
        }
      );
    });

    /* ---------------- RESPONSE ---------------- */

    return response.status(200).json({
      success: true,
      msg: ["Property booked successfully", "تم حجز العقار بنجاح"],
      property_booking_id: insertResult.insertId,
      booking_random_id
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: ["Internal server error", "خطأ في الخادم الداخلي"],
      error: error.message
    });
  }
}




const getUserPropertyBookings = async (request, response) => {
  try {

    const { user_id, property_type_id } = request.query;

    /* ---------------- REQUIRED FIELD CHECK ---------------- */

    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: ["User id is required", "معرف المستخدم مطلوب"],
        key: "user_id"
      });

    /* ---------------- CHECK USER ---------------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id 
        FROM user_master 
        WHERE user_id = ?
        AND delete_flag = 0`;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["User not found", "المستخدم غير موجود"]
      });
    }

    /* ---------------- FETCH BOOKINGS ---------------- */

    const bookings = await new Promise((resolve, reject) => {

      let query = `
        SELECT 
          pb.property_booking_id,
          pb.property_ad_id,
          pb.property_id,
          pb.user_id,
          pb.pricing_type,
          pb.checkin_date,
          pb.checkout_date,
          pb.total_nights,
          pb.total_amount,
          pb.max_adult,
          pb.max_child,
          pb.booking_status,
          pb.payment_status,
          pb.createtime,

          p.property_name_english, 
          pt.property_type_name_arabic, 
          pt.property_type_name,
          pt.vector_image,
          pt.property_type_image,
          p.property_type,

          pam.guard_name_english,
          pam.guard_name_arabic,
          pam.guard_number,
          pam.address,
          pam.latitude,
          pam.longitude,

          cm.country_name,
          citym.city_name,
          dm.destination_english,

          GROUP_CONCAT(DISTINCT am.amenity_name SEPARATOR ', ') AS amenity_names

        FROM property_booking_master pb

        LEFT JOIN property_advertisement_master pam
          ON pb.property_ad_id = pam.property_ad_id

        LEFT JOIN country_master cm
          ON pam.country_id = cm.country_id

        LEFT JOIN city_master citym
          ON pam.city_id = citym.city_id

        LEFT JOIN destination_master dm
          ON pam.destination_id = dm.destination_id
        
        LEFT JOIN property_master p 
          ON p.property_id = pb.property_id

        LEFT JOIN property_type_master pt 
          ON pt.property_type_id = p.property_type

        LEFT JOIN property_advertisement_amenity paa
          ON pam.property_ad_id = paa.property_ad_id
          AND paa.delete_flag = 0

        LEFT JOIN amenity_master am
          ON paa.amenity_id = am.amenity_id
          AND am.delete_flag = 0
          AND am.status = 1

        WHERE pb.user_id = ?
        AND pb.delete_flag = 0
        AND pam.delete_flag = 0 
        AND pb.cancle_status = 0 
        AND pb.booking_status IN (0, 1)
      `;

      /* -------- APPLY FILTER ONLY IF PROVIDED -------- */

      let params = [user_id];

      if (property_type_id) {
        query += ` AND p.property_type = ?`;
        params.push(property_type_id);
      }

      query += `
        GROUP BY pb.property_booking_id
        ORDER BY pb.property_booking_id DESC
      `;

      connection.query(query, params, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });

    });

    if (bookings.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["No bookings found", "لا توجد حجوزات"]
      });
    }

    /* ---------------- FORMAT ---------------- */

    bookings.forEach(item => {

      item.booking_date = moment(item.createtime).format("MMM DD, YYYY");
      item.checkin_date = moment(item.checkin_date).format("MMM DD, YYYY");
      item.checkout_date = moment(item.checkout_date).format("DD-MM-YYYY");

      item.property_type_name = [
        item.property_type_name,
        item.property_type_name_arabic
      ];
      

      /* -------- BOOKING TIME LABEL -------- */

      item.booking_time_label =
        item.total_nights === 1
          ? "1 Day"
          : `${item.total_nights} Days`;

      /* -------- STATUS LABELS -------- */

      const bookingStatusMap = {
        0: "Upcoming",
        1: "Ongoing",
        2: "Completed",
        3: "Cancelled"
      };

      const paymentStatusMap = {
        0: "Pending",
        1: "Successful",
        2: "Failed"
      };

      item.booking_status_label =
        bookingStatusMap[item.booking_status] || "Unknown";

      item.payment_status_label =
        paymentStatusMap[item.payment_status] || "Unknown";

    });

    /* ---------------- RESPONSE ---------------- */

    return response.status(200).json({
      success: true,
      msg: ["Booking list fetched successfully", "تم جلب قائمة الحجوزات بنجاح"],
      data: bookings
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: ["Internal server error", "خطأ في الخادم الداخلي"],
      error: error.message
    });
  }
}

const getUserPropertyHistoryBookings = async (request, response) => {
  try {

    const { user_id } = request.query;

    if (!user_id)
      return response.status(200).json({
        success: false,
        msg: ["User id is required", "معرف المستخدم مطلوب"],
        key: "user_id"
      });

    /* ---------------- CHECK USER ---------------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id 
        FROM user_master 
        WHERE user_id = ?
        AND delete_flag = 0`;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["User not found", "المستخدم غير موجود"]
      });
    }

    /* ---------------- FETCH BOOKINGS ---------------- */

    const bookings = await new Promise((resolve, reject) => {

      const query = `
        SELECT 
          pb.property_booking_id,
          pb.property_ad_id,
          pb.booking_random_id,
          pb.property_id,
          pb.user_id,
          pb.pricing_type,
          pb.checkin_date,
          pb.checkout_date,
          pb.total_nights,
          pb.total_amount,
          pb.max_adult,
          pb.max_child,
          pb.booking_status,
          pb.payment_status,
          pb.cancle_status,
          pb.cancle_reason,
          pb.createtime,
          pt.property_type_name,
          pt.property_type_name_arabic,

          prm.property_name_english,

          pam.guard_name_english,
          pam.guard_name_arabic,
          pam.guard_number,
          pam.address,
          pam.latitude,
          pam.longitude,

          cm.country_name,
          citym.city_name,
          dm.destination_english,

          /* ✅ COVER IMAGE */
          pim.image_path AS cover_image,

          GROUP_CONCAT(DISTINCT am.amenity_name SEPARATOR ', ') AS amenity_names

        FROM property_booking_master pb

        LEFT JOIN property_advertisement_master pam
          ON pb.property_ad_id = pam.property_ad_id

        LEFT JOIN property_master prm
          ON pb.property_id = prm.property_id

        LEFT JOIN country_master cm
          ON pam.country_id = cm.country_id

        LEFT JOIN city_master citym
          ON pam.city_id = citym.city_id

        LEFT JOIN destination_master dm
          ON pam.destination_id = dm.destination_id
        
        LEFT JOIN property_type_master pt 
          ON pt.property_type_id = prm.property_type

        /* ✅ COVER IMAGE JOIN */
        LEFT JOIN property_image_master pim
          ON pim.property_ad_id = pam.property_ad_id
          AND pim.is_cover = 1

        LEFT JOIN property_advertisement_amenity paa
          ON pam.property_ad_id = paa.property_ad_id
          AND paa.delete_flag = 0

        LEFT JOIN amenity_master am
          ON paa.amenity_id = am.amenity_id
          AND am.delete_flag = 0
          AND am.status = 1

        WHERE pb.user_id = ?
        AND pb.delete_flag = 0
        AND pam.delete_flag = 0 
        AND (pb.cancle_status = 1 OR pb.booking_status NOT IN (0, 1))

        GROUP BY pb.property_booking_id

        ORDER BY pb.property_booking_id DESC
      `;

      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });

    });

    if (bookings.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["No bookings found", "لا توجد حجوزات"]
      });
    }

    bookings.forEach(item => {

      item.booking_date = moment(item.checkin_date).format("MMM DD, YYYY")
      item.checkin_date = moment(item.checkin_date).format("DD-MM-YYYY")
      item.checkout_date = moment(item.checkout_date).format("DD-MM-YYYY")

      item.property_type_name = [item.property_type_name, item.property_type_name_arabic]

      if (item.total_nights === 1) {
        item.booking_time_label = "1 Day";
      } else {
        item.booking_time_label = `${item.total_nights} Days`;
      }

      const bookingStatusMap = {
        0: "Upcoming",
        1: "Ongoing",
        2: "Completed",
        3: "Cancelled"
      };

      const paymentStatusMap = {
        0: "Pending",
        1: "Successful",
        2: "Failed"
      };

      item.booking_status_label = bookingStatusMap[item.booking_status] || "Unknown";
      item.payment_status_label = paymentStatusMap[item.payment_status] || "Unknown";

    });

    return response.status(200).json({
      success: true,
      msg: ["Booking list fetched successfully", "تم جلب قائمة الحجوزات بنجاح"],
      data: bookings
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: ["Internal server error", "خطأ في الخادم الداخلي"],
      error: error.message
    });
  }
}


const viewPropertyBooking = async (request, response) => {
  try {

    const { property_booking_id } = request.query;

    if (!property_booking_id) {
      return response.status(200).json({
        success: false,
        msg: ["Property booking id is required", "معرف الحجز مطلوب"],
        key: "property_booking_id"
      });
    }

    /* ---------------- FETCH BOOKING + PROPERTY ---------------- */

    const results = await new Promise((resolve, reject) => {

      const query = `
        SELECT 
          pb.*,

          pam.guard_name_english,
          pam.guard_name_arabic,
          pam.guard_number,
          pam.address,
          pam.latitude,
          pam.longitude,
          pam.user_id AS owner_id,

          pam.description_english,
          pam.description_arabic,

          prm.property_name_english,
          prm.property_name_arabic,

          pt.property_type_name,
          pt.property_type_name_arabic,

          cm.country_name,
          cm.country_name_arabic,

          citym.city_name,
          citym.city_name_arabic,

          pim.property_image_id,
          pim.image_path,
          pim.is_cover,

          am.amenity_id,
          am.amenity_name,
          am.amenity_icon

        FROM property_booking_master pb

        LEFT JOIN property_advertisement_master pam
          ON pb.property_ad_id = pam.property_ad_id

        LEFT JOIN property_master prm
          ON prm.property_id = pb.property_id

        LEFT JOIN property_type_master pt
          ON pt.property_type_id = prm.property_type

        LEFT JOIN country_master cm
          ON pam.country_id = cm.country_id

        LEFT JOIN city_master citym
          ON pam.city_id = citym.city_id

        LEFT JOIN property_image_master pim
          ON pam.property_ad_id = pim.property_ad_id

        LEFT JOIN property_advertisement_amenity paa
          ON pam.property_ad_id = paa.property_ad_id
          AND paa.delete_flag = 0

        LEFT JOIN amenity_master am
          ON paa.amenity_id = am.amenity_id
          AND am.delete_flag = 0
          AND am.status = 1

        WHERE pb.property_booking_id = ?
        AND pb.delete_flag = 0
        AND pam.delete_flag = 0
      `;

      connection.query(query, [property_booking_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });

    });

    if (results.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["Booking not found", "الحجز غير موجود"]
      });
    }

    const row = results[0];

    /* ---------------- FORMAT BOOKING ---------------- */

    let data = {

      /* BASIC BOOKING */
      property_booking_id: row.property_booking_id,
      booking_random_id: row.booking_random_id,
      property_ad_id: row.property_ad_id,
      property_id: row.property_id,
      user_id: row.user_id,
      owner_id: row.owner_id,

      description_english: [row.description_english, row.description_arabic],
      description_arabic: row.description_arabic,

      pricing_type: row.pricing_type,
      checkin_date: moment(row.checkin_date).format("MMM DD, YYYY"),
      checkout_date: moment(row.checkout_date).format("MMM DD, YYYY"),
      total_nights: row.total_nights,
      total_amount: row.total_amount,

      max_adult: row.max_adult,
      max_child: row.max_child,

      coupon_code: row.coupon_code ? row.coupon_code : "NA",
      coupon_discount: row.coupon_discount ? row.coupon_discount : 0,
      discount_percentage: row.discount_percentage ? row.discount_percentage : 0,
      discount: row.discount_percentage ? row.discount_percentage : 0,

      booking_status: row.booking_status,
      booking_string: "0 for Upcoming, 1 for ongoing, 2 for completed, 3=cancel",
      payment_status: row.payment_status,
      payment_string: "0 for pending, 1 for successfully, 2 for failed",

      transaction_id: row.transaction_id,
      cancel_status: row.cancle_status,

      createtime: row.createtime,

      /* LABELS */
      booking_date: moment(row.checkin_date).format("MMM DD, YYYY"),
      booking_time_label: row.total_nights === 1
        ? "1 Day"
        : `${row.total_nights} Days`,

      booking_status_label: {
        0: "Upcoming",
        1: "Ongoing",
        2: "Completed",
        3: "Cancelled"
      }[row.booking_status] || "Unknown",

      payment_status_label: {
        0: "Pending",
        1: "Successful",
        2: "Failed"
      }[row.payment_status] || "Unknown",

      cancel_status_label: row.cancle_status == 1 ? "Cancelled" : "Active",
      

      /* PROPERTY DETAILS (LIKE VIEW API) */

      property_name_english: row.property_name_english,
      

      property_type_name: [
        row.property_type_name,
        row.property_type_name_arabic
      ],

      country_name: [
        row.country_name,
        row.country_name_arabic
      ],

      city_name: [
        row.city_name,
        row.city_name_arabic
      ],

      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,

      guard_name_english: row.guard_name_english,
      guard_name_arabic: row.guard_name_arabic,
      guard_number: row.guard_number,

      /* EXTRA LIKE VIEW API */
      images: [],
      property_images: [],
      cover_image: null,

      amenities: [],
      amenity_names_string: ""

    };

    /* ---------------- HANDLE IMAGES ---------------- */

    results.forEach(r => {

      if (r.property_image_id) {

        const exists = data.property_images
          .some(img => img.property_image_id === r.property_image_id);

        if (!exists) {

          const imageObj = {
            property_image_id: r.property_image_id,
            image_path: r.image_path,
            is_cover: r.is_cover
          };

          if (r.is_cover == 1) {
            data.cover_image = r.image_path;
          } else {
            data.images.push(imageObj);
          }

          data.property_images.push(imageObj);
        }
      }

      /* ---------------- AMENITIES ---------------- */

      if (r.amenity_id) {

        const exists = data.amenities
          .some(a => a.id === r.amenity_id);

        if (!exists) {
          data.amenities.push({
            id: r.amenity_id,
            name: r.amenity_name,
            amenity_icon: r.amenity_icon
          });
        }
      }

    });

    data.amenity_names_string = data.amenities
      .map(a => a.name)
      .join(", ");

    /* ---------------- FINAL RESPONSE ---------------- */

    return response.status(200).json({
      success: true,
      msg: ["Booking details fetched successfully", "تم جلب تفاصيل الحجز بنجاح"],
      data
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: ["Internal server error", "خطأ في الخادم الداخلي"],
      error: error.message
    });
  }
}

const getAllPropertyType = async (request, response) => {
  const { user_id } = request.query
  try{
        if (!user_id)
      return response.status(200).json({
        success: false,
        msg: ["User id is required", "معرف المستخدم مطلوب"],
        key: "user_id"
      })

       const CheckUser = await new Promise((resolve, reject) => {
      const query = `
        SELECT user_id 
        FROM user_master 
        WHERE user_id = ?
        AND delete_flag = 0`;
      connection.query(query, [user_id], (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    if (CheckUser.length === 0) {
      return response.status(200).json({
        success: false,
        msg: ["User not found", "المستخدم غير موجود"]
      });
    }

    const getData = await new Promise((resolve, reject) => {
      let getSqlQuery = "SELECT property_type_id, property_type_name,vector_image, property_type_name_arabic, property_type_image,createtime FROM property_type_master WHERE delete_flag = 0"
      connection.query(getSqlQuery, (err, res)=>{
        if(err) reject(err)
          else resolve(res)
      })
    })

    if(getData.length == 0){
      return response.status(200).json({ success:true, msg: languageMessage.msgDataNotFound, data:[] })
    }

    getData.forEach(item => {
      item.property_type_label = [item.property_type_name, item.property_type_name_arabic]
    })

      return response.status(200).json({ success:true, msg: languageMessage.msgDataNotFound, data:getData })

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: ["Internal server error", "خطأ في الخادم الداخلي"],
      error: error.message || error
    });
  }
}

const getPropertyByCityAndType = async (request, response) => {
  const { user_id, city_id, property_type } = request.query;

  try {

    /* ---------- VALIDATION ---------- */

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!city_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "city_id",
      });
    }

    if (!property_type) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_type",
      });
    }

    /* ---------- USER CHECK ---------- */

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";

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
        active_status: 0,
      });
    }

    /* ---------- DELETE CHAT ---------- */

    await new Promise((resolve, reject) => {
      connection.query(
        "DELETE FROM chat_status_master WHERE user_id = ?",
        [user_id],
        (err) => err ? reject(err) : resolve()
      );
    });

    /* ---------- FETCH PROPERTIES ---------- */

    const properties = await new Promise((resolve, reject) => {

      const sql = `
        SELECT 
          pam.property_ad_id,
          pam.address,
          pam.max_adult,
          pam.max_child,
          pam.coupon_code,
          pam.discount_percentage,
          pam.coupon_discount,

          prm.property_name_english,
          prm.property_name_arabic,

          pt.property_type_name,
          pt.property_type_name_arabic,
          pt.vector_image,
          pt.property_type_image,

          co.country_name,
          co.country_name_arabic,

          c.city_name,
          c.city_name_arabic,

          pim.image_path,
          pim.is_cover,

          pam.one_day_price,
          pam.one_day_active,
          pam.weekday_price,
          pam.weekday_active,
          pam.weekend_price,
          pam.weekend_active,
          pam.full_week_price,
          pam.full_week_active,

          IF(fm.favourite_id IS NULL,0,1) AS favourite_status,

          /* ✅ ADD THIS BLOCK */
          IFNULL(rr.avg_rating,0.0) AS rating

        FROM property_advertisement_master pam

        LEFT JOIN property_master prm
          ON prm.property_id = pam.property_id

        LEFT JOIN property_type_master pt
          ON pt.property_type_id = prm.property_type

        LEFT JOIN country_master co
          ON co.country_id = pam.country_id

        LEFT JOIN city_master c
          ON c.city_id = pam.city_id

        LEFT JOIN property_image_master pim
          ON pim.property_ad_id = pam.property_ad_id
          AND pim.is_cover = 1

        LEFT JOIN favourite_master fm
          ON fm.trip_id = pam.property_ad_id
          AND fm.user_id = ?
          AND fm.entity_type = 1
          AND fm.delete_flag = 0

        /* ✅ ADD THIS JOIN */
        LEFT JOIN (
          SELECT 
            trip_id,
            ROUND(AVG(total_rating),1) AS avg_rating
          FROM rating_review_master
          WHERE delete_flag = 0
          AND entity_type = 1
          GROUP BY trip_id
        ) rr ON rr.trip_id = pam.property_ad_id

        WHERE pam.delete_flag = 0
        AND pam.city_id = ?
        AND prm.property_type = ?

        ORDER BY pam.property_ad_id DESC
      `;

      connection.query(sql, [user_id, city_id, property_type], (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });

    });

    if (properties.length === 0) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msgDataNotFound,
        favourite_arr: [],
      });
    }

    /* ---------- FORMAT SAME AS FAV API ---------- */

    let favourite_arr = properties.map(row => {

      let priceOptions = [];

      if (row.one_day_active == 1 && row.one_day_price > 0)
        priceOptions.push(row.one_day_price);

      if (row.weekday_active == 1 && row.weekday_price > 0)
        priceOptions.push(row.weekday_price);

      if (row.weekend_active == 1 && row.weekend_price > 0)
        priceOptions.push(row.weekend_price);

      if (row.full_week_active == 1 && row.full_week_price > 0)
        priceOptions.push(row.full_week_price);

      let starting_price = priceOptions.length
        ? Math.min(...priceOptions)
        : 0;

      return {

        property_ad_id: row.property_ad_id,

        property_name_english: [
          row.property_name_english,
          row.property_name_arabic
        ],

        property_type_name: [
          row.property_type_name,
          row.property_type_name_arabic
        ],
        vector_image: row.vector_image,
        property_type_image: row.property_type_image,

        country_name: [
          row.country_name,
          row.country_name_arabic
        ],

        city_name: [
          row.city_name,
          row.city_name_arabic
        ],

        image_path: row.image_path,

        max_adult: row.max_adult,
        max_child: row.max_child,

        coupon_code: row.coupon_code,
        coupon_discount: row.coupon_discount,
        discount_percentage: row.discount_percentage,

        address: row.address,

        starting_price,

        favourite_status: row.favourite_status,

        /* ✅ ADD THIS */
        rating: parseFloat(row.rating),

        favourite_status_label: "0 for not favourite, 1 for favourite"
      };

    });

    /* ---------- FINAL RESPONSE ---------- */

    return response.status(200).json({
      success: true,
      msg: languageMessage.msgDataFound,
      favourite_arr
    });

  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

const getAllPropertyTypeByCity = async (request, response) => {
  const { user_id, city_id } = request.query;

  if (!user_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "user_id",
    });

  if (!city_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "city_id",
    });

  try {

    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";

    connection.query(checkUser, [user_id], async (err, res) => {

      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      const property_type_arr = await getPropertyTypesByCity(city_id);

      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        property_type_arr,
      });

    });

  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: err.message,
    });
  }
}

async function getPropertyTypesByCity(city_id) {

  return new Promise((resolve, reject) => {

    const query = `
      SELECT 
        GROUP_CONCAT(DISTINCT pm.property_type) AS all_property_types
      FROM property_advertisement_master pam

      LEFT JOIN property_master pm 
        ON pam.property_id = pm.property_id

      WHERE pam.delete_flag = 0
        AND pam.status = 1
        AND pam.city_id = ?
    `;

    connection.query(query, [city_id], (err, result) => {

      if (err) return reject(err.message);

      if (!result || result.length === 0 || !result[0].all_property_types)
        return resolve("NA");

      // ✅ flatten + unique
      const allIds = [
        ...new Set(
          result[0].all_property_types
            .split(",")
            .map((id) => id.trim())
        ),
      ];

      if (allIds.length === 0) return resolve("NA");

      const placeholders = allIds.map(() => "?").join(",");

      const typeQuery = `
        SELECT 
          property_type_id,
          property_type_name,
          property_type_name_arabic, vector_image,
          property_type_image
        FROM property_type_master
        WHERE delete_flag = 0
        AND property_type_id IN (${placeholders})
      `;

      connection.query(typeQuery, allIds, (err2, types) => {

        if (err2) return reject(err2.message);

        if (!types || types.length === 0) return resolve("NA");

        const property_type_arr = types.map((row) => ({
          property_type_id: row.property_type_id,
          property_type_name: [
            row.property_type_name,
            row.property_type_name_arabic
          ],
          property_type_image: row.property_type_image,
          vector_image: row.vector_image,
        }));

        resolve(property_type_arr);

      });

    });

  });
}

const getNotificationBookingStatus = async (request, response) => {
  const {user_id, property_booking_id} = request.query
  try{

    if (!user_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "user_id",
      });
    }

    if (!property_booking_id) {
      return response.status(200).json({
        success: false,
        msg: languageMessage.msg_empty_param,
        key: "property_booking_id",
      });
    }

    const CheckUser = await new Promise((resolve, reject) => {
      const query =
        "SELECT user_id, active_flag FROM user_master WHERE user_id = ? AND delete_flag = 0 AND user_type = 1";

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
        active_status: 0,
      });
    }

    const getStatus = await new Promise((resolve, reject) => {
      let getSql = "SELECT property_booking_id, booking_status FROM property_booking_master WHERE property_booking_id = ? AND delete_flag = 0"
      connection.query(getSql, [property_booking_id], (errors, results) => {
        if(errors) reject(errors)
          else resolve(results)
      })
    })

    if(getStatus.length == 0){
      return response.status(200).json({ success:true, msg: languageMessage.msgDataNotFound, data:{} })
    }

    getStatus.forEach(data => {
      data.booking_status_label = "0 for Upcoming, 1 for ongoing, 2 for completed"
    })

    return response.status(200).json({ success:true, msg: languageMessage.msgDataNotFound, data:getStatus[0] })


  } catch (error) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: error.message,
    });
  }
}

async function getCitiesByPropertyType(property_type_id) {
  return new Promise((resolve, reject) => {

    // const query = `
    //   SELECT DISTINCT 
    //     cm.city_id,
    //     cm.city_name,
    //     cm.city_image,
    //     cm.city_name_arabic

    //   FROM city_master cm

    //   INNER JOIN property_advertisement_master pam 
    //     ON cm.city_id = pam.city_id

    //   INNER JOIN property_master pm 
    //     ON pam.property_id = pm.property_id

    //   WHERE 
    //     pam.delete_flag = 0
    //     AND pam.status = 1
    //     AND cm.delete_flag = 0
    //     AND pm.property_type = ?

    //   ORDER BY cm.city_id DESC
    // `;

    const query = `
  SELECT DISTINCT 
    cm.city_id,
    cm.city_name,
    cm.city_image,
    cm.city_name_arabic

  FROM property_advertisement_master pam

  INNER JOIN property_master pm 
    ON pam.property_id = pm.property_id
    AND pm.delete_flag = 0

  INNER JOIN city_master cm 
    ON cm.city_id = pam.city_id
    AND cm.delete_flag = 0

  WHERE 
    pam.delete_flag = 0
    AND pam.status = 1
    AND pm.property_type = ?

  ORDER BY cm.city_id DESC
`;


    connection.query(query, [property_type_id], async (err, result) => {

      if (err) return reject(err.message);

      if (!result || result.length === 0) return resolve("NA");

      const city_arr = [];

      for (const row of result) {

        // OPTIONAL (like destination rating)
        // const rating = await getCityAvgPropertyRating(row.city_id);

        city_arr.push({
          city_id: row.city_id,
          city_name: [row.city_name, row.city_name_arabic],
          city_image: row.city_image
          // rating
        });
      }

      resolve(city_arr);

    });

  });
}

const getAllCityByPropertyType = async (request, response) => {
  const { user_id, property_type_id } = request.query;

  if (!user_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "user_id",
    });

  if (!property_type_id)
    return response.status(200).json({
      success: false,
      msg: languageMessage.msg_empty_param,
      key: "property_type_id",
    });

  try {
    const checkUser =
      "SELECT active_flag, user_id FROM user_master WHERE user_id = ? AND delete_flag = 0";

    connection.query(checkUser, [user_id], async (err, res) => {

      if (err) {
        return response.status(200).json({
          success: false,
          msg: languageMessage.internalServerError,
          error: err.message,
        });
      }

      const city_arr = await getCitiesByPropertyType(property_type_id);

      return response.status(200).json({
        success: true,
        msg: languageMessage.msgDataFound,
        city_arr,
      });

    });

  } catch (err) {
    return response.status(200).json({
      success: false,
      msg: languageMessage.internalServerError,
      error: err.message,
    });
  }
}






module.exports = {
  fetchCountry,
  fetchCity,
  getContent,
  getContentById,
  addContactUs,
  homePageAPI,
  viewAllDestination,
  viewAllBoats,
  fetchTripByBoat,
  fetchTripByDestinationActivity,
  viewTripById,
  getAllFoodCategroy,
  fetchfoodById,
  fetchTimeSlots,
  tripBooking,
  checkAvailableSlots,
  fetchMyBookings,
  checkAvailableTickets,
  getFaq,
  addFavourite,
  myFavourite,
  getAllNotifications,
  deleteSingleNotification,
  clearAllNotifications,
  addRating,
  getAllDestination,
  getAllActivity,
  getAddons,
  getPickupPoint,
  viewBookingDetails,
  getTripAddonController,
  getAllActivityList,
  filterTripBookingByTriptypeId,
  getAllPickupPoints,
  getAllPropertyPickupPoints,
  downloadApp,
  shareTrip,
  cancelTripStatus,
  cancelPropertyBooking,
  updateBookingStatus,
  updatePropertyBookingToOngoing,
  updatePropertyBookingToCompleted,
  getHistoryUser,
  getAvailableSlotStatus,
  fileUpload,
  checkCouponDiscount,
  checkPropertyCouponDiscount,
  getAdminNumber,
  userChatStatus,
  getActiveStatus,
  getAllPropertyRatingUser,
  getAllRatingUser,
  getTripStatus,
  getAllActivitiesByDestination,
  sendReminderEmails,
  paymentHideShow,
  ViewPropertyAdvertisement,
  getAllBoatAdvertisements,
  getAllAdvertisements,
  propertyBooking,
  getUserPropertyBookings,
  getUserPropertyHistoryBookings,
  viewPropertyBooking,
  addPropertyRating,
  getAllPropertyType,
  getPropertyByCityAndType,
  getAllPropertyTypeByCity,
  getNotificationBookingStatus,
  getAllCityByPropertyType
};
