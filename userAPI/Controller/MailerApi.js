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
        from: "support@myboatonline.com",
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
                        <td  style="background: #188a8b;  padding-bottom:60px;">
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
                        <td  style="background:#188a8b;  padding-bottom:60px;">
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

// async function contectusMailer(
//     admin_name,
//     email,
//     fromName,
//     app_name,
//     message,
//     title,
//     useremail,
//     app_logo
// ) {


//     const mailHost = "mail.meribhiapp.com";
//     const mailPort = "465";
//     const mailUsername = "support@meribhiapp.com";
//     const mailPassword = "rPN8AM8FQz3p";
//     const mailSMTPSecure = "ssl";
//     const mailFrom = "support@meribhiapp.com";

//     let transporter = nodemailer.createTransport({
//         host: mailHost,
//         port: mailPort,
//         secure: mailSMTPSecure === "ssl",
//         auth: {
//             user: mailUsername,
//             pass: mailPassword,
//         },
//         tls: {
//             rejectUnauthorized: false,
//         },
//     });


//     let mailOptions = {
//         from: `"${fromName}" <${mailFrom}>`,
//         to: email,
//         subject: title,
//         html: `<!DOCTYPE html>
//     <head>
//         <meta name="viewport" content="width=device-width, initial-scale=1" />
//         <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
//         <meta charset="UTF-8">
//         <title>Welcome to ${app_name}</title>
//     </head>
//     <body style="margin: 0; padding: 0; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">
//         <table cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">
//         <tr>
//             <td class="pad-l-r-b" style="background-color:#ECEFF1; padding:0 70px 40px;">
//                 <table cellpadding="0" cellspacing="0" class="full-wid">
//                 </table>
//                 <table cellpadding="0" cellspacing="0" style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">
//                 <tr>
//                 <td>
//                     <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">
//                         <tr>
//                             <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">
//                                 <img src=${app_logo} alt="" width="20%" >
//                                 <h2>Contact Us</h2>
//                             </td>
//                         </tr>
//                         <tr><td></td></tr>  
//                         <tr>
//                             <td class="content" style="padding:40px 40px;">
//                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${admin_name}, </b></p>
//                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b>  ${fromName}  </b> Want to contact with you..!! </p>
//                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b> Email : </b> ${useremail} ,</p>
//                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0">  <b> Message : </b> ${message}. </p>
//                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">
//                                 Regards,                    
//                                 </p>
//                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">
//                                 ${app_name}
//                                 </p>
//                             </td>
//                         </tr>
//                         <tr>                
//                             <td style="background-color:#5DC89A; padding-bottom:60px;">
//                                 <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">
//                                 <tr>
//                                     <td>     
//                                         <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">
//                                             <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">
//                                             &#169;   ${moment().year()} ${app_name} |  All right Reserved
//                                             </p>
//                                             <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#000000; line-height:20px; margin-bottom:40px;">
//                                             <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#fff; line-height:20px;">
//                                                 This email and any files transmitted with it are confidential and intended solely for the use of the individual or entity to whom they are addressed. 
//                                                 If you have received this email in error, please notify the system manager. This message contains confidential information and is intended only for the individual named. 
//                                                 If you are not the named addressee, you should not disseminate, distribute or copy this email. Please notify the sender immediately by email if you have received this email by mistake and delete this email from your system. 
//                                                 If you are not the intended recipient, you are notified that disclosing, copying, distributing or taking any action in reliance on the contents of this information is strictly prohibited.
//                                             </p>
//                                         </div>
//                                     </td>
//                                 </tr>
//                                 </table>
//                             </td>
//                         </tr>              
//                     </table>
//                 </td>
//                 </tr>   
//             </table>
//         </td>
//         </tr>   
//         </table>
//     </body>
//     </html>`,
//     };

//     try {
//         let info = await transporter.sendMail(mailOptions);
//         console.log("Message sent: %s", info.messageId);
//         return "yes";
//     } catch (error) {
//         console.error("Error occurred while sending email:", error.message);
//         return "no";
//     }
// }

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

async function contactUsMailer(postData) {

    const mailHost = 'mail.myboatonline.com';

    const mailPort = 465;

    const mailUsername = 'support@myboatonline.com';

    const mailPassword = 'IAXgDLmH-24H@YjR';

    const mailSMTPSecure = 'ssl';

    const mailFrom = 'support@myboatonline.com';
    const year = '2025'




    let transporter = nodemailer.createTransport({

        host: mailHost,

        port: mailPort,

        secure: mailSMTPSecure === 'ssl',

        auth: {

            user: mailUsername,

            pass: mailPassword

        },

        tls: {

            rejectUnauthorized: false,

        }

    })





    let mailOptions = {

        from: `${postData.app_name} <${mailFrom}>`,

        to: postData.userEmail,

        subject: postData.title,

        html: `



        <!DOCTYPE html>



        <html>



            <head>



                <meta name="viewport" content="width=device-width, initial-scale=1" />



                <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />



                <title>Welcome to ${postData.fromName}</title>



            </head>



            <body style="margin: 0; padding: 0;font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">



                <table cellspacing="0" cellpadding="0" align="center" width="768" class="outer-tbl" style="margin:0 auto;">



                    <tr>



                        <td class="pad-l-r-b" style="background-color:#FFFFFF; padding:0 70px 40px;">



                            <table cellpadding="0" cellspacing="0" class="full-wid">



            



                            </table>



            



                            <table cellpadding="0" cellspacing="0" style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">



                                <tr>



                                    <td>



                                        <table border="0" style="margin:0; width:100%" cellpadding="0" cellspacing="0">



                                            <tr style="background: #188A8B;
;">



                                                <td class="logo" style="padding:40px 0 30px 0; text-align:center; border-bottom:1px solid #000000;background-color: #188A8B;">



                                                    <img src="${postData.app_name}" alt="" width="15%" height="18%" style="background-color: #e4d7d2; padding:5px">



                                                    <h1 style="color:white;">Contact Us Reply</h1>



                                                </td>



                                            </tr>



                                            <tr><td></td></tr>



                                            <tr>



                                                <td class="content" style="padding:40px 40px;">



                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#060b48; margin-top:0">



                                                    </p>



                                



                                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${postData.admin_name}, </b></p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b>  ${postData.fromName}  </b> Want to contact with you..!! </p>
                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b> Email : </b> ${postData.useremail} ,</p>
                                 <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0">  <b> Message : </b> ${postData.message}. </p>
                                <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">



                                



                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#188A8B; margin-top:0">
                                                    Regards,                  
                                                    </p>
                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#188A8B; margin-top:0">
                                                    ${postData.app_name}                    
                                                    </p>



                                                </td>



                                            </tr>



                                            <tr>



                                                <td style="background:#188A8B; padding-bottom:60px;">



                                                    <table style="width:100%;background-color: #188A8B;" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">



                                                        <tr>



                                                            <td>   



                                                                <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">



                                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#fffcfc; margin-top:40px; line-height:20px;">



                                                                    &#169; 2025 ${postData.app_name} | All right Reserved



                                                                    </p>



                                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:#fffcfc; line-height:20px; margin-bottom:40px;">



                                                                    The content of this message is confidential. If you have received it by mistake, please inform us by an email reply and then delete the message. It is forbidden to copy, forward, or in any way reveal the contents of this message to anyone.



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



        </html>



    `

    }





    try {

        let info = await transporter.sendMail(mailOptions);

        console.log('Message sent: %s', info.messageId);

        var data = {

            status: 'yes'

        }

        return data;

    } catch (error) {

        console.error('Error occurred while sending email:', error.message);

        return error.message;

    }

}

//send email to admin 
async function sendEmailToAdmin(postData) {

    const mailHost = 'mail.myboatonline.com';

    const mailPort = 465;

    const mailUsername = 'support@myboatonline.com';

    const mailPassword = 'IAXgDLmH-24H@YjR';

    const mailSMTPSecure = 'ssl';

    const mailFrom = 'support@myboatonline.com';
    const year = '2025'




    let transporter = nodemailer.createTransport({

        host: mailHost,

        port: mailPort,

        secure: mailSMTPSecure === 'ssl',

        auth: {

            user: mailUsername,

            pass: mailPassword

        },

        tls: {

            rejectUnauthorized: false,

        }

    })

    let mailOptions = {
        from: `${postData.app_name} <${mailFrom}>`,
        to: postData.adminEmail, // send to admin
        subject: `New Message from ${postData.userName}`,
        html: `
  <!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
      <title>${postData.app_name} - New Message</title>
    </head>
    <body style="margin:0; padding:0; font-size:14px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:60px; padding-bottom:60px; background:#f4f4f4;">
      <table cellspacing="0" cellpadding="0" align="center" width="700" style="margin:0 auto; background:#fff; border-radius:6px; box-shadow:0 0 15px #ccc;">
        <tr style="background:#188A8B;">
          <td style="text-align:center; padding:30px 20px; border-radius:6px 6px 0 0;">
            <img src="${postData.app_logo}" alt="${postData.app_name}" width="80" style="margin-bottom:10px;" />
            <h2 style="color:#ffffff; margin:0;">${postData.app_name}</h2>
          </td>
        </tr>
        <tr>
          <td style="padding:40px;">
            <p style="font-size:15px; color:#333;">Dear <b>Admin</b>,</p>
            <p style="font-size:15px; color:#333; line-height:22px;">
              You have an <b>unread message</b> from <b>${postData.userName}</b>.
            </p>
            <p style="font-size:15px; color:#333; line-height:22px;">
              Please log in to your admin dashboard to review and respond to this message promptly.
            </p>
            <p style="margin-top:25px; font-size:15px; color:#188A8B; font-weight:bold;">
              Regards <br/>
              ${postData.userName} 
            </p>
          </td>
        </tr>
        <tr style="background:#188A8B;">
          <td style="text-align:center; padding:20px 40px; border-radius:0 0 6px 6px;">
            <p style="font-size:13px; color:#fff; margin:0;">&#169; ${new Date().getFullYear()} ${postData.app_name} | All Rights Reserved</p>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `
    };





    try {

        let info = await transporter.sendMail(mailOptions);

        console.log('Message sent: %s', info.messageId);

        var data = {

            status: 'yes'

        }

        return data;

    } catch (error) {

        console.error('Error occurred while sending email:', error.message);

        return error.message;

    }

}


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
        from: "support@myboatonline.com",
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









module.exports = {
    sendMail,
    mailer,
    mailBodyForgetPassword,
    ForgetPasswordMail,
    contactUsMailer,
    purchaseSubscription,
    sendEmailToAdmin

};


