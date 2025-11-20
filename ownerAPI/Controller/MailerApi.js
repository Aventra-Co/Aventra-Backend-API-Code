const nodemailer = require("nodemailer");
var moment = require("moment");

async function mailer(
    email,
    fromName,
    app_name,
    message,
    subject,
    title,
    app_logo,
    otp
    // subject
) {


    // Assuming you have defined these variables somewhere
    const mailHost = "mail.myboatonline.com";
    const mailPort = "465";
    const mailUsername = "support@myboatonline.com";
    const mailPassword = "IAXgDLmH-24H@YjR";
    const mailSMTPSecure = "ssl";
    const mailFrom = "support@myboatonline.com";

    // Create a SMTP transporter
    let transporter = nodemailer.createTransport({
        host: mailHost,
        port: mailPort,
        secure: mailSMTPSecure === "ssl",
        auth: {
            user: mailUsername,
            pass: mailPassword,
        },
        tls: {
            rejectUnauthorized: false,
        },
    });

    // Message object
    let mailOptions = {
        from: "support@meribhiapp.com",
        to: email, // list of receivers
        subject: subject, // Subject line
        html: `<!DOCTYPE html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
            <title>Welcome to 'MUSA APP '</title>
        </head>
    
        <body style="margin: 0; padding: 0; background-color:#ECEFF1; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">
            <table  cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">
            <tr>
                <td class="pad-l-r-b" style="background-color:#ECEFF1; padding:0 70px 40px;">
                    <table cellpadding="0" cellspacing="0" class="full-wid">
            
                    </table>
    
                <table cellpadding="0" cellspacing="0"  style="width:100%; background-color:#ffffff; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">
            <tr>
            <td>
                <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">
                            <img src="${app_logo}" alt="" width="20%" >
                            <h2>${title}</h2>
                        </td>
                    </tr>
                    <tr><td></td></tr>  
                    <tr>
                        <td class="content" style="padding:40px 40px;">
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${fromName} </b> , </p>
                            
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> ${message} <b> ${otp} </b> </p>
            
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">
                            Regards,                    
                            </p>
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">
                          ${app_name}
                            </p>
                        </td>
                    </tr>
                    <tr>                
                        <td  style="background: #F96909;  padding-bottom:60px;">
                            <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">
                            <tr>
                                <td>     
                                    <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">
                                        <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">
                                        &#169; ${moment().year()}  ${app_name} |  All right Reserved
                                        </p>
                                        <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#000000; line-height:20px; margin-bottom:40px;">
                                        <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#fff; line-height:20px;">
                                            This email and any files transmitted with it are confidential and intended solely for the use of the individual or entity to whom they are addressed. 
                                                                If you have received this email in error, please notify the system manager. This message contains confidential information and is intended only for the individual named. 
                                                                If you are not the named addressee, you should not disseminate, distribute or copy this email. Please notify the sender immediately by email if you have received this email by mistake and delete this email from your system. 
                                                                If you are not the intended recipient, you are notified that disclosing, copying, distributing or taking any action in reliance on the contents of this information is strictly prohibited.
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        
                </table>
                </td>
            </tr>              
    </table>
    </td>
    </tr>        
    </table>
    </td>
    </tr>   
    </table>
    </body>
    </html>`,
    };

    // Send mail with defined transport object
    try {
        let info = await transporter.sendMail(mailOptions);
        console.log("Message sent: %s", info.messageId);
        var data = {
            status: "yes",
            otp: otp,
        };
        return data;
    } catch (error) {
        console.error("Error occurred while sending email:", error.message);
        return "no";
    }
}

async function purchaseSubscription(
    email,
    fromName,
    app_name,
    message,
    subject,
    title,
    app_logo

) {


    // Assuming you have defined these variables somewhere
    const mailHost = "mail.myboatonline.com";
    const mailPort = "465";
    const mailUsername = "support@myboatonline.com";
    const mailPassword = "IAXgDLmH-24H@YjR";
    const mailSMTPSecure = "ssl";
    const mailFrom = "support@myboatonline.com";

    // Create a SMTP transporter
    let transporter = nodemailer.createTransport({
        host: mailHost,
        port: mailPort,
        secure: mailSMTPSecure === "ssl",
        auth: {
            user: mailUsername,
            pass: mailPassword,
        },
        tls: {
            rejectUnauthorized: false,
        },
    });

    // Message object
    let mailOptions = {
        from: "support@meribhiapp.com",
        to: email,
        subject: title,
        html: `<!DOCTYPE html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
            <title>Welcome to 'MUSA APP '</title>
        </head>
    
        <body style="margin: 0;	padding: 0; background-color:#ECEFF1; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif;	padding-top:70px; padding-bottom:70px;">
            <table  cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">
            <tr>
                <td class="pad-l-r-b" style="background-color:#ECEFF1; padding:0 70px 40px;">
                    <table cellpadding="0" cellspacing="0" class="full-wid">
            
                    </table>
    
                <table cellpadding="0" cellspacing="0"  style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">
            <tr>
            <td>
                <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">
                            <img src="${app_logo}" alt="" width="20%" >
                            <h2>${subject}</h2>
                        </td>
                    </tr>
                    <tr><td></td></tr>	
                    <tr>
                        <td class="content" style="padding:40px 40px;">
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${fromName} </b> , </p>
                            
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> ${message} </p>
            
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">
                            Best Regards,                  	
                            </p>
                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">
                          ${app_name} 
                            </p>
                        </td>
                    </tr>
                    <tr>              	
                        <td  style="background: #F96909;  padding-bottom:60px;">
                            <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">
                            <tr>
                                <td>	 
                                    <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">
                                        <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">
                                        &#169; ${moment().year()}  ${app_name} |  All right Reserved
                                        </p>
                                        <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#000000; line-height:20px; margin-bottom:40px;">
                                        <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#fff; line-height:20px;">
                                            This email and any files transmitted with it are confidential and intended solely for the use of the individual or entity to whom they are addressed. 
                                                                If you have received this email in error, please notify the system manager. This message contains confidential information and is intended only for the individual named. 
                                                                If you are not the named addressee, you should not disseminate, distribute or copy this email. Please notify the sender immediately by email if you have received this email by mistake and delete this email from your system. 
                                                                If you are not the intended recipient, you are notified that disclosing, copying, distributing or taking any action in reliance on the contents of this information is strictly prohibited.
                                        </p>



                                        
                                    </div>
                                </td>
                            </tr>
                        
                </table>
                </td>
            </tr>              
    </table>
    </td>
    </tr>        
    </table>
    </td>
    </tr>   
    </table>
    </body>
    </html>`,
    };

    // Send mail with defined transport object
    try {
        let info = await transporter.sendMail(mailOptions);
        console.log("Message sent: %s", info.messageId);
        var data = {
            status: "yes",

        };
        return data;
    } catch (error) {
        console.error("Error occurred while sending email:", error.message);
        return "no";
    }
}

async function contectusMailer(
    admin_name,
    user_type_name,
    email,
    fromName,
    app_name,
    message,
    title,
    useremail,
    app_logo
) {
    const mailHost = "mail.myboatonline.com";
    const mailPort = "465";
    const mailUsername = "support@myboatonline.com";
    const mailPassword = "IAXgDLmH-24H@YjR";
    const mailSMTPSecure = "ssl";
    const mailFrom = "support@myboatonline.com";

    let transporter = nodemailer.createTransport({
        host: mailHost,
        port: mailPort,
        secure: mailSMTPSecure === "ssl",
        auth: {
            user: mailUsername,
            pass: mailPassword,
        },
        tls: {
            rejectUnauthorized: false,
        },
    });

    let mailOptions = {
        from: `"${fromName}" <${mailFrom}>`,
        to: email,
        subject: title,
        html: `<!DOCTYPE html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
        <meta charset="UTF-8">
        <title>Welcome to ${app_name}</title>
    </head>
    <body style="margin: 0; padding: 0; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">
        <table cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">
        <tr>
            <td class="pad-l-r-b" style="background-color:#ECEFF1; padding:0 70px 40px;">
                <table cellpadding="0" cellspacing="0" class="full-wid">
                </table>
                <table cellpadding="0" cellspacing="0" style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">
                <tr>
                <td>
                    <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">
                        <tr>
                            <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">
                                <img src=${app_logo} alt="" width="20%" >
                                <h2>Contact to ${user_type_name}</h2>
                            </td>
                        </tr>
                        <tr><td></td></tr>  
                        <tr>
                            <td class="content" style="padding:40px 40px;">
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${admin_name}, </b></p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b>  ${fromName}  </b> Want to contact with you..!! </p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b> Email : </b> ${useremail} ,</p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0">  <b> Message : </b> ${message}. </p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">
                                Regards,                    
                                </p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">
                                ${app_name}
                                </p>
                            </td>
                        </tr>
                        <tr>                
                            <td style="background-color:#5DC89A; padding-bottom:60px;">
                                <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">
                                <tr>
                                    <td>     
                                        <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">
                                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">
                                            &#169;   ${moment().year()} ${app_name} |  All right Reserved
                                            </p>
                                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#000000; line-height:20px; margin-bottom:40px;">
                                            <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#fff; line-height:20px;">
                                                This email and any files transmitted with it are confidential and intended solely for the use of the individual or entity to whom they are addressed. 
                                                If you have received this email in error, please notify the system manager. This message contains confidential information and is intended only for the individual named. 
                                                If you are not the named addressee, you should not disseminate, distribute or copy this email. Please notify the sender immediately by email if you have received this email by mistake and delete this email from your system. 
                                                If you are not the intended recipient, you are notified that disclosing, copying, distributing or taking any action in reliance on the contents of this information is strictly prohibited.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                                </table>
                            </td>
                        </tr>              
                    </table>
                </td>
                </tr>   
            </table>
        </td>
        </tr>   
        </table>
    </body>
    </html>`,
    };

    try {
        let info = await transporter.sendMail(mailOptions);
        console.log("Message sent: %s", info.messageId);
        return "yes";
    } catch (error) {
        console.error("Error occurred while sending email:", error.message);
        return "no";
    }
}

// mine

// const sendmail = (email, title, message) => {
//   return new Promise((resolve, reject) => {
//     let mailTransporter = nodemailer.createTransport({
//       service: "gmail",

//       auth: {
//         user: "rahulrajak.youngdecade@gmail.com",

//         pass: "cileuouafratdmbr",
//       },

//       tls: {
//         rejectUnauthorized: false,
//       },
//     });

//     const mailOptions = {
//       from: "support@rickshawpedia.com",

//       to: email,

//       subject: title,

//       html: `

//         <!DOCTYPE html>

//         <html>

//         <head>

//           <meta name="viewport" content="width=device-width, initial-scale=1">

//           <meta http-equiv="Content-Type" content="text/html; charset=utf-8">

//           <title>Welcome to Cinema App</title>

//         </head>

//         <body style="margin: 0; padding: 0; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">

//           <table cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">

//             <tr>

//               <td class="pad-l-r-b" style="background-color:#ECEFF1; padding:0 70px 40px;">

//                 <table cellpadding="0" cellspacing="0" class="full-wid"></table>

//                 <table cellpadding="0" cellspacing="0" style="width:100%; background-color:#FFFFFF; border-radius:4px; box-shadow:0 0 20px #ccc; margin-top:40px">

//                   <tr>

//                     <td>

//                       <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">

//                         <tr>

//                           <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">

//                             <img src="" alt="" width="20%">

//                             <h2>Contact Us</h2>

//                           </td>

//                         </tr>

//                         <tr>

//                           <td class="content" style="padding:40px 40px;">

//                             <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0">Dear ${email},</p>

//                             <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0">${message}</p>

//                             <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">Regards,</p>

//                           </td>

//                         </tr>

//                         <tr>

//                           <td style="background-color:#194d33; padding-bottom:60px;">

//                             <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">

//                               <tr>

//                                 <td>

//                                   <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">

//                                     <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">&#169; All rights reserved</p>

//                                   </div>

//                                 </td>

//                               </tr>

//                             </table>

//                           </td>

//                         </tr>

//                       </table>

//                     </td>

//                   </tr>

//                 </table>

//               </td>

//             </tr>

//           </table>

//         </body>

//         </html>

//       `,
//     };

//     mailTransporter.sendMail(mailOptions, function (err) {
//       if (err) {
//         console.error("Error sending email:", err);

//         reject({ success: false, msg: "Error sending email" });
//       } else {
//         console.log("Email sent successfully");

//         resolve({ success: true, msg: "Email sent successfully" });
//       }
//     });
//   });
// };

// vikash sir

// mailfunction.js

// Nodemailer transporter
var mailSMTPSecure = "ssl";

var transporter = nodemailer.createTransport({
    host: "mail.myboatonline.com",
    port: 465, // Port number should be an integer
    secure: mailSMTPSecure === "ssl", // true for 465, false for other ports
    auth: {
        user: "support@myboatonline.com",
        pass: "IAXgDLmH-24H@YjR",
    },
    tls: {
        rejectUnauthorized: false, // for testing purposes only, to avoid certificate validation errors
    },
});

// Function to send email
async function sendMail(email, subject, mailBody) {
    const mailOptions = {
        from: "support@meribhiapp.com",
        to: email,
        subject: subject,
        html: mailBody,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        return { success: true, message: "Email sent successfully", info };
    } catch (error) {
        return {
            success: false,
            message: "Failed to send email",
            error: error.message,
        };
    }
}


// forget password

var mailSMTPSecure = "ssl";

var transporter = nodemailer.createTransport({
    host: "mail.myboatonline.com",
    port: 465, // Port number should be an integer
    secure: mailSMTPSecure === "ssl", // true for 465, false for other ports
    auth: {
        user: "support@myboatonline.com",
        pass: "IAXgDLmH-24H@YjR",
    },
    tls: {
        rejectUnauthorized: false, // for testing purposes only, to avoid certificate validation errors
    },
});

// Function to send email
async function ForgetPasswordMail(email, subject, mailBody) {
    const mailOptions = {
        from: "support@myboatonline.com",
        to: email,
        subject: subject,
        html: mailBody,
    };

    try {
        // Use transporter to send email
        const info = await transporter.sendMail(mailOptions);
        return {
            success: true,
            message: "Forget password email sent successfully.",
            info,
        };
    } catch (error) {
        return {
            success: false,
            message: "Failed to send forget password email.",
            error: error.message,
        };
    }
}

function mailBodyForgetPassword(postData) {
    const year = new Date().getFullYear();

    const mailBody = `<!DOCTYPE html>

  <head>

      <meta name="viewport" content="width=device-width, initial-scale=1" />

      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />

      <title>Welcome to ${postData.app_name}</title>

  </head>



  <body style="margin: 0; padding: 0; background-color:#ECEFF1; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">

      <table  cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">

      <tr>

          <td class="pad-l-r-b" style="background-color:#ECEFF1; padding:0 70px 40px;">

              <table cellpadding="0" cellspacing="0" class="full-wid">

      

              </table>



          <table cellpadding="0" cellspacing="0"  style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">

      <tr>

      <td>

          <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">

              <tr>

                  <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">

                      <img src="${postData.app_logo}" alt="" width="20%" >

                      <h2>${postData.subject}</h2>

                  </td>

              </tr>

              <tr><td></td></tr>  

              <tr>

                  <td class="content" style="padding:40px 40px;">

                      <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${postData.fromName} </b> , </p>

                      

                      <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> ${postData.message} <b> ${postData.otp} </b> </p>

      

                      <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">

                      Regards,                    

                      </p>

                      <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">

                    ${postData.app_name}

                      </p>

                  </td>

              </tr>

              <tr>                

                  <td  style="background-color:#009640; padding-bottom:60px;">

                      <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">

                      <tr>

                          <td>     

                              <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">

                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">

                                  &#169; ${moment().year()}  ${postData.app_name} |  All right Reserved

                                  </p>

                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#000000; line-height:20px; margin-bottom:40px;">

                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#fff; line-height:20px;">

                                      This email and any files transmitted with it are confidential and intended solely for the use of the individual or entity to whom they are addressed. 

                                                          If you have received this email in error, please notify the system manager. This message contains confidential information and is intended only for the individual named. 

                                                          If you are not the named addressee, you should not disseminate, distribute or copy this email. Please notify the sender immediately by email if you have received this email by mistake and delete this email from your system. 

                                                          If you are not the intended recipient, you are notified that disclosing, copying, distributing or taking any action in reliance on the contents of this information is strictly prohibited.

                                  </p>

                              </div>

                          </td>

                      </tr>

                  

          </table>

          </td>

      </tr>              

</table>

</td>

</tr>        

</table>

</td>

</tr>   

</table>

</body>

</html>`;

    return mailBody;
}




async function mailerAccountStaffCreate(
    app_name,
    l_name,
    title,
    f_name,
    email,
    password,
    app_logo
) {
    const mailHost = "mail.myboatonline.com";
    const mailPort = 465;
    const mailUsername = "support@myboatonline.com";
    const mailPassword = "IAXgDLmH-24H@YjR";
    const mailFrom = "support@myboatonline.com";

    let transporter = nodemailer.createTransport({
        host: mailHost,
        port: mailPort,
        secure: true, // SSL enabled
        auth: {
            user: mailUsername,
            pass: mailPassword,
        },
        tls: {
            rejectUnauthorized: false,
        },
    });

    let mailOptions = {
        from: `"${app_name}" <${mailFrom}>`,
        to: email, // Send to the approved doctor
        subject: title,
        html: `<!DOCTYPE html>
          <head>
              <meta name="viewport" content="width=device-width, initial-scale=1" />
              <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
              <meta charset="UTF-8">
              <title>Welcome to ${app_name}</title>
          </head>
          <body style="margin: 0; padding: 0; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">
              <table cellspacing="0" cellpadding="0" align="center" width="768" style="margin:0 auto;">
                  <tr>
                      <td style="background-color:#ECEFF1; padding:0 70px 40px;">
                          <table cellpadding="0" cellspacing="0" style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">
                              <tr>
                                  <td style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #188A8B; background-color: #188A8B">
                                      <img src="${app_logo}" alt="" width="20%" >
                                      <p style="color: #ffffffff">ðŸŽ‰ Congratulations, Your MyBoat Staff Account is Created!</p>
                                  </td>
                              </tr>
                              <tr>
                                  <td style="padding:40px 40px;">
                                        <p>Dear <b>${l_name}</b>,</p>
                                        <p>We are pleased to inform you that your account has been successfully Created on <b>${app_name}</b>.</p>
                                        <p><b>Your Login Details :</b></p>
                                        <p><b>User Name :</b> ${f_name}</p>
                                        <p><b>Password :</b> ${password}</p>
                                        <p><b>Email :</b> ${email}</p>
                                        <p>You can now log in to your account and start using our platform.</p>
                                        <p>If you have any questions, feel free to contact us.</p>
                                        <p style="font-size:15px; color:#333333; font-weight:bold">
                                          ${app_name} App Team
                                        </p>
                                      <p style="font-size:15px; color:#333333;">If you cannot view this email properly, please open it in your browser.</p>
                                  </td>
                              </tr>
                              <tr>
                                  <td style="background-color: #188A8B; padding-bottom:60px;">
                                      <table style="width:100%" border="0" cellspacing="0" cellpadding="0" align="center">
                                          <tr>
                                              <td>     
                                                  <div style="margin:0 auto; text-align:center; padding:0 100px">
                                                      <p style="font-size:14px; color:#ffffff; margin-top:40px;">
                                                          &#169; 2025 ${app_name} | All rights reserved.
                                                      </p>
                                                      <p style="font-size:12px; color:#fff; line-height:20px;">
                                                          This email and any files transmitted with it are confidential. If you received this email by mistake, please notify the sender and delete it.
                                                      </p>
                                                  </div>
                                              </td>
                                          </tr>
                                      </table>
                                  </td>
                              </tr>              
                          </table>
                      </td>
                  </tr>   
              </table>
          </body>
          </html>`,
    };

    try {
        let info = await transporter.sendMail(mailOptions);
        console.log("Message sent: %s", info.messageId);
        return { status: "yes" };
    } catch (error) {
        console.error("Error occurred while sending email:", error.message);
        return { status: "no", error: error.message };
    }
}




module.exports = {
    sendMail,
    mailer,
    mailBodyForgetPassword,
    ForgetPasswordMail,
    contectusMailer,
    purchaseSubscription,
    mailerAccountStaffCreate
};


