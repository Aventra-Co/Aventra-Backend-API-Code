const connection = require("../Model/connection.js");
const languageMessage = require("../Controller/languageMessage");
const moment = require("moment-timezone");
let createtime = moment().tz("Asia/kolkata").format("YYYY-MM-DD HH:mm:ss");
let updatetime = moment().tz("Asia/kolkata").format("YYYY-MM-DD HH:mm:ss");
let axios = require("axios");
const crypto = require("crypto");
require("dotenv").config();

const MERCHANT_MID = process.env.MERCHANT_MID;
const SECRET_KEY = process.env.SECRET_KEY;
// const SUCCESS_URL = "https://demo.bookeey.com/portal/paymentSuccess";
// const FAILURE_URL = "https://demo.bookeey.com/portal/paymentfailure";

// var data = "";
// var hashedData = "";

function generateBookeeyHash({
  mid,
  txnRefNo,
  su,
  fu,
  amt,
  crossCat,
  secretKey,
  rndnum,
}) {
  const dataString = `${mid}|${txnRefNo}|${su}|${fu}|${amt}|${crossCat}|${secretKey}|${rndnum}`;
  const hashMac = crypto
    .createHash("sha512")
    .update(dataString, "utf8")
    .digest("hex");
  return { dataString, hashMac };
}
const PaymentAPI = async (req, res) => {
  try {
    const { customerName, customerEmail, amount, paymethod } = req.body;
    if (!customerName || !customerEmail || !amount || !paymethod) {
      return res.status(400).json({
        error: "Missing customerName, customerEmail or amount or paymethod",
      });
    }

    let payType = "";
    if (paymethod == 1) {
      payType = "credit";
    } else if (paymethod == 2) {
      payType = "KNET";
    } else if (paymethod == 3) {
      payType = "amex";
    } else if (paymethod == 4) {
      payType = "Bookeey";
    }
    // const amt = Number(amount).toFixed(2).replace(/\.00$/, "");
    // const amt = Number(amount).toFixed(2);
    const amt = Number(amount);


    // 2. Generate TXN IDs and randoms
    const txnRefNo = String(Math.floor(Math.random() * 9e15) + 1e15);
    const rndnum = String(Math.floor(Math.random() * 90000) + 10000);
    const crossCat = "GEN";

    const SUCCESS_URL = `https://meribhiapp.com/2025/my_boat/server/userAPI/PaymentSuccess`;
    const FAILURE_URL = `https://meribhiapp.com/2025/my_boat/server/userAPI/PaymentFailure`;

    // 3. Generate the HashMAC
    const { dataString, hashMac } = generateBookeeyHash({
      mid: MERCHANT_MID,
      txnRefNo,
      su: SUCCESS_URL,
      fu: FAILURE_URL,
      amt: amt,
      crossCat,
      secretKey: SECRET_KEY,
      rndnum,
    });

    const paymentRequest = {
      DBRqst: "PY_ECom",
      Do_Appinfo: {
        AppTyp: "MOB",
        IPAddrs: req.ip || "127.0.0.1",
        Country: "KW",
        AppVer: "1.0",
        ApiVer: "2.1",
        APPID: "",
        MdlID: "",
      },
      Do_MerchDtl: {
        MerchUID: MERCHANT_MID,
        BKY_PRDENUM: "ECom",
        FURL: FAILURE_URL,
        SURL: SUCCESS_URL,
      },
      Do_PyrDtl: {
        Pyr_MPhone: "50012345",
        ISDNCD: "+965",
        Pyr_Name: customerName,
        Pyr_Email: customerEmail,
      },
      Do_TxnHdr: {
        Merch_Txn_UID: txnRefNo,
        PayFor: "ECom",
        Paymethod: payType,
        Txn_HDR: rndnum,
        hashMac,
      },
      Do_TxnDtl: [
        {
          SubMerchUID: MERCHANT_MID,
          Txn_AMT: amt,
        },
      ],
    };

    const data_arr = [
      customerName,
      customerEmail,
      MERCHANT_MID,
      txnRefNo,
      SUCCESS_URL,
      FAILURE_URL,
      amt,
      crossCat,
      rndnum,
      dataString,
      hashMac,
      createtime,
      updatetime,
    ];

    const sql =
      "INSERT INTO bookeey_payment_master(user_name,user_email,merchent_id,transaction_no,Success_URL,Failure_URL,Amount,CrossCat,Random_No,data,hash_data,createtime,updatetime) Values(?,?,?,?,?,?,?,?,?,?,?,?,?)";

    connection.query(sql, data_arr, async (err, dbResult) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: languageMessage.internalServerError,
          key: "1",
        });
      }
      if (dbResult.affectedRows === 0) {
        return res.status(200).json({
          success: false,
          message: ["Data Not Inserted"],
        });
      }

      try {
        const paymentGatewayResponse = await axios.post(
          "https://demo.bookeey.com/pgapi/api/payment/requestLink",
          paymentRequest,
          { headers: { "Content-Type": "application/json" } }
        );

        res.json({
          MerchantTX: txnRefNo,
          random: rndnum,
          data: `${MERCHANT_MID}|${txnRefNo}|${SUCCESS_URL}|${FAILURE_URL}|${amt}|${crossCat}|${SECRET_KEY}|${rndnum}`,
          hash: hashMac,
          paymentRequest,
          bookeeyResponse: paymentGatewayResponse.data,
          PayUrl: paymentGatewayResponse.data.PayUrl || null,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: "Bookeey API Error",
          error: error.message,
        });
      }
    });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", msg: error.message });
  }
};

// function verifyBookeeyHash(
//   { mid, txnRefNo, su, fu, amt, crossCat, secretKey, rndnum },
//   receivedHash
// ) {
//   const data = `${mid}|${txnRefNo}|${su}|${fu}|${amt}|${crossCat}|${secretKey}|${rndnum}`;
//   const calculatedHash = crypto
//     .createHash("sha512")
//     .update(data, "utf8")
//     .digest("hex");
//   return calculatedHash.toLowerCase() === String(receivedHash).toLowerCase();
// }

// const paymentSuccess = (req, res) => {
//   try {
//     const body = req.query;
//     const txnRefNo = body.merchantTxnId;
//     const txnId = body.txnId;
//     // const rndnum = body.random;
//     // const receivedHash = body.hash;
//     let status = "success";
//     if (body.errorCode == 0) status = "success";
//     else status = "failure";

//     let hashCheck = "";
//     const checkHash =
//       "SELECT hash_data FROM bookeey_payment_master WHERE transaction_no = ?";
//     connection.query(checkHash, [txnRefNo], async (err, result) => {
//       if (err) {
//         return response.status(200).json({
//           status: false,
//           checkPaymentStatus:
//             "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=InternalServerError",
//         });
//       }
//       if (result.length === 0) {
//         return response.status(200).json({
//           status: false,
//           checkPaymentStatus:
//             "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=unAuthorizedPayment",
//         });
//       }

//       hashCheck = result[0].hash_data;

//       const finalRequest = {
//         Mid: MERCHANT_MID,
//         MerchantTxnRefNo: [txnRefNo],
//         HashMac: hashCheck,
//       };

//       let paymentFinalResponse = "";
//       try {
//         paymentFinalResponse = await axios.post(
//           "https://demo.bookeey.com/pgapi/api/payment/paymentstatus",
//           finalRequest,
//           { headers: { "Content-Type": "application/json" } }
//         );
//       } catch (error) {
//         res.status(500).json({
//           success: false,
//           message: "Bookeey payment Status API Error",
//           error: error.message,
//         });
//       }

//       // return res.json({
//       let bookeyFinalResponseData = paymentFinalResponse.data.PaymentStatus;
//       let finalStatus =
//         paymentFinalResponse.data.PaymentStatus[0].finalStatus || null;
//       // });

//       if (finalStatus == "success") {
//         const sqlUpdate =
//           "UPDATE bookeey_payment_master SET payment_status = 1 WHERE transaction_no = ? AND delete_flag = 0";
//         connection.query(sqlUpdate, [txnRefNo], (err1, res1) => {
//           if (err1) {
//             return response.status(200).json({
//               status: false,
//               checkPaymentStatus:
//                 "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=internalServerError",
//             });
//           }
//           if (res1.affectedRows === 0) {
//             return response.status(200).json({
//               status: false,
//               checkPaymentStatus:
//                 "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=unauthorizedAccess",
//             });
//           }
//         });
//       } else {
//         return res.status(200).JSON({
//           message: "Payment Cancelled !",
//           successResponse: `https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentCancel`,
//         });
//       }

//       return res.status(200).JSON({
//         message: "Payment Successful!",
//         successResponse: `https://meribhiapp.com/2025/my_boat/server/userAPI/finalSuccess?finalStatus=${finalStatus}&transaction_id=${txnRefNo}`,
//       });
//     });
//   } catch (error) {
//     return response.status(200).json({
//       success: false,
//       finalResponse: `https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=SomethingWentWrong`,
//     });
//   }
// };

const paymentSuccess = (req, res) => {
  try {
    const body = req.query;
    const txnRefNo = body.merchantTxnId;
    const txnId = body.txnId;
    let status = "success";
    if (body.errorCode == 0) status = "success";
    else status = "failure";

    const checkHash =
      "SELECT hash_data FROM bookeey_payment_master WHERE transaction_no = ?";
    connection.query(checkHash, [txnRefNo], async (err, result) => {
      if (err) {
        return res.status(200).json({
          status: false,
          checkPaymentStatus:
            "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=InternalServerError",
        });
      }
      if (result.length === 0) {
        return res.status(200).json({
          status: false,
          checkPaymentStatus:
            "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=unAuthorizedPayment",
        });
      }

      const hashCheck = result[0].hash_data;
      const finalRequest = {
        Mid: MERCHANT_MID,
        MerchantTxnRefNo: [txnRefNo],
        HashMac: hashCheck,
      };

      try {
        const paymentFinalResponse = await axios.post(
          "https://demo.bookeey.com/pgapi/api/payment/paymentstatus",
          finalRequest,
          { headers: { "Content-Type": "application/json" } }
        );

        const bookeyFinalResponseData = paymentFinalResponse.data.PaymentStatus;
        const finalStatus =
          paymentFinalResponse.data.PaymentStatus[0].finalStatus || null;

        if (finalStatus == "success") {
          const sqlUpdate =
            "UPDATE bookeey_payment_master SET payment_status = 1 WHERE transaction_no = ? AND delete_flag = 0";
          connection.query(sqlUpdate, [txnRefNo], async (err1, res1) => {
            if (err1 || res1.affectedRows === 0) {
              return res.status(200).json({
                status: false,
                checkPaymentStatus:
                  "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=internalServerError",
              });
            }
            return res.status(200).json({
              message: "Payment Successful!",
              successResponse: `https://meribhiapp.com/2025/my_boat/server/userAPI/finalSuccess?finalStatus=${finalStatus}&transaction_id=${txnRefNo}`,
            });
          });
        } else {
          return res.status(200).json({
            message: "Payment Cancelled!",
            successResponse: `https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentCancel`,
          });
        }
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: "Bookeey payment Status API Error",
          error: error.message,
        });
      }
    });
  } catch (error) {
    return res.status(200).json({
      success: false,
      finalResponse: `https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=SomethingWentWrong`,
    });
  }
};

// const paymentSuccess = async (req, res) => {
//   try {
//     const body = req.query;
//     const txnRefNo = body.merchantTxnId;

//     if (!txnRefNo) {
//       const redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=transactionIdNotFound";
//       return await handleRedirectResponse(redirectUrl, res);
//     }

//     const status = body.errorCode == 0 ? "success" : "failure";

//     const checkHash =
//       "SELECT hash_data FROM bookeey_payment_master WHERE transaction_no = ?";
//     const [hashResult] = await connection
//       .promise()
//       .query(checkHash, [txnRefNo]);

//     if (!hashResult || hashResult.length === 0) {
//       const redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=unAuthorizedPayment";
//       return await handleRedirectResponse(redirectUrl, res);
//     }

//     const hashCheck = hashResult[0].hash_data;
//     const finalRequest = {
//       Mid: MERCHANT_MID,
//       MerchantTxnRefNo: [txnRefNo],
//       HashMac: hashCheck,
//     };

//     const paymentFinalResponse = await axios.post(
//       "https://demo.bookeey.com/pgapi/api/payment/paymentstatus",
//       finalRequest,
//       { headers: { "Content-Type": "application/json" } }
//     );

//     const finalStatus = paymentFinalResponse.data.PaymentStatus[0]
//       ? paymentFinalResponse.data.PaymentStatus[0].finalStatus
//       : null;

//     if (finalStatus !== "success") {
//       const redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentCancel";
//       return await handleRedirectResponse(redirectUrl, res);
//     }

//     const sqlUpdate =
//       "UPDATE bookeey_payment_master SET payment_status = 1 WHERE transaction_no = ? AND delete_flag = 0";
//     const [updateResult] = await connection
//       .promise()
//       .query(sqlUpdate, [txnRefNo]);

//     if (updateResult.affectedRows === 0) {
//       const redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=internalServerError";
//       return await handleRedirectResponse(redirectUrl, res);
//     }

//     const successRedirectUrl = `https://meribhiapp.com/2025/my_boat/server/userAPI/finalSuccess?finalStatus=${finalStatus}&transaction_id=${txnRefNo}`;
//     return await handleRedirectResponse(successRedirectUrl, res);
//   } catch (error) {
//     console.error("Payment processing error:", error);

//     let redirectUrl;
//     if (error.code && error.code.startsWith("ER_")) {
//       redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=DBInternalServerError";
//     } else if (error.response) {
//       redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentGatewayError";
//     } else {
//       redirectUrl =
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=SomethingWentWrong";
//     }

//     return await handleRedirectResponse(redirectUrl, res);
//   }
// };

// const paymentFailure = (req, res) => {
//     const transactionId = req.query.merchantTxnId;

//     if (!transactionId) {
//         return res.status(200).json({
//             status: false,
//             checkPaymentStatus: "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=transactionIdNotFound",
//         });
//     }

//     const sql = `
//     UPDATE bookeey_payment_master
//     SET payment_status = 2
//     WHERE payment_status = 0 AND transaction_no = ?
//   `;

//     connection.query(sql, [transactionId], (err, result) => {
//         if (err) {
//             // console.error("Error updating payment status on failure:", err);
//             return res.status(200).json({
//                 status: false,
//                 checkPaymentStatus: "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=DBInternalServerError",
//             });
//         }
//         if (result.affectedRows === 0) {
//             return res.status(200).json({
//                 status: false,
//                 checkPaymentStatus: "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentNotDone",
//             });
//         }
//         return res.status(200).send({
//             status: false,
//             checkPaymentStatus: "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentNotDone",
//         });
//     });
// };

// const paymentFailure = async (req, res) => {
//   try {
//     const transactionId = req.query.merchantTxnId;

//     if (!transactionId) {
//       console.error("Payment Failure: Transaction ID not provided");
//       return res.status(400).json({
//         success: false,
//         error: "transaction_id_required",
//         message: "Transaction ID is required",
//         redirectUrl:
//           "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=transactionIdNotFound",
//       });
//     }

//     const sql = `
//             UPDATE bookeey_payment_master
//             SET payment_status = 2
//             WHERE payment_status = 0 AND transaction_no = ?
//         `;

//     const [result] = await connection.promise().query(sql, [transactionId]);

//     if (result.affectedRows === 0) {
//       console.warn(
//         `Payment Failure: No record updated for transaction ${transactionId}`
//       );
//       return res.status(404).json({
//         success: false,
//         error: "payment_not_found_or_already_processed",
//         message: "Payment record not found or already processed",
//         redirectUrl:
//           "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentNotDone",
//       });
//     }

//     console.log(
//       `Payment Failure: Successfully updated status for transaction ${transactionId}`
//     );
//     return res.status(200).json({
//       success: true,
//       message: "Payment failure recorded successfully",
//       transactionId,
//       redirectUrl:
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentFailed",
//     });
//   } catch (error) {
//     console.error("Payment Failure - Unexpected error:", error);

//     if (error.code && error.code.startsWith("ER_")) {
//       return res.status(500).json({
//         success: false,
//         error: "database_error",
//         message: "A database error occurred",
//         redirectUrl:
//           "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=DBInternalServerError",
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       error: "server_error",
//       message: "An unexpected error occurred",
//       redirectUrl:
//         "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=InternalServerError",
//     });
//   }
// };
const finalFailure = async (req, res) => {
  const { reason } = req.query;
  res.send("Final Payment Fail " + reason);
};

const finalSuccess = async (req, res) => {
  const { data } = req.query;
  res.send("Final Payment Successs " + data);
};

const paymentFailure = async (req, res) => {
  try {
    const transactionId = req.query.merchantTxnId;

    if (!transactionId) {
      return res.status(200).json({
        success: false,
        redirectUrl:
          "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=transactionIdNotFound"
      })
      // return await handleRedirectResponse(redirectUrl, res);
    }

    const sql = `
            UPDATE bookeey_payment_master
            SET payment_status = 2
            WHERE payment_status = 0 AND transaction_no = ?
        `;

    const [result] = await connection.promise().query(sql, [transactionId]);

    if (result.affectedRows === 0) {
      return res.status(200).json({
        success: false,
        redirectUrl:
          "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentNotDone"
      })
      // return await handleRedirectResponse(redirectUrl, res);
    }

    return res.status(200).json({
      success: false,
      redirectUrl:
        "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=PaymentFailed"
    })
    // return await handleRedirectResponse(successRedirectUrl, res);
  } catch (error) {
    console.error("Payment Failure - Unexpected error:", error);

    let redirectUrl;
    if (error.code && error.code.startsWith("ER_")) {
      return res.status(200).json({
        success: false,
        redirectUrl:
          "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=DBInternalServerError"
      })
    } else {
      return res.status(200).json({
        success: false,
        redirectUrl:
          "https://meribhiapp.com/2025/my_boat/server/userAPI/finalFailure?reason=InternalServerError"
      })
    }

    // return await handleRedirectResponse(redirectUrl, res);
  }
};

// async function handleRedirectResponse(redirectUrl, res) {
//   try {
//     const response = await axios.get(redirectUrl, {
//       maxRedirects: 0,
//       validateStatus: function (status) {
//         return status >= 200 && status < 400;
//       },
//     });

//     return res
//       .status(response.status)
//       .set(response.headers)
//       .send(response.data);
//   } catch (error) {
//     console.error("Redirect failed:", error);

//     return res.status(500).json({
//       success: false,
//       error: "redirect_failed",
//       message: "Failed to process payment failure redirect",
//       redirectUrl: redirectUrl,
//     });
//   }
// }

// const paymentFailure = (req, res) => {
//   const body = req.query;
//   return res.send("Payment Failed. Please try again.");
// };

// const paymentCallback = async (req, res) => {
//   try {
//     const { errorCode, merchantTxnId, txnId, status } = req.query;

//     if (!merchantTxnId) {
//       return res.status(400).send("Invalid callback: missing merchantTxnId");
//     }

//     let newStatus = "FAILED";
//     if (errorCode === "0") newStatus = "SUCCESS";

//     if (newStatus === "SUCCESS") {
//       res.send("Payment successful! Thank you for your purchase.");
//     } else {
//       res.send("Payment failed or cancelled. Please try again.");
//     }
//   } catch (error) {
//     console.error("Callback error:", error);
//     res.status(500).send("Server error");
//   }
// };

module.exports = {
  PaymentAPI,
  paymentSuccess,
  paymentFailure,
  finalFailure,
  finalSuccess,
};
