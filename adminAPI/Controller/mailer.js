const nodemailer = require('nodemailer')

let mailHost = 'mail.myboatonline.com';
let mailPort = 465;
let mailUsername = 'support@myboatonline.com';
let mailPassword = 'IAXgDLmH-24H@YjR';
let mailSMTPSecure = 'ssl';
let mailFrom = 'support@myboatonline.com';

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
});

async function mailer(postData) {
    const mailHost = 'mail.myboatonline.com';
    const mailPort = 465;
    const mailUsername = 'support@myboatonline.com';
    const mailPassword = 'IAXgDLmH-24H@YjR';
    const mailSMTPSecure = 'ssl';
    const mailFrom = 'support@myboatonline.com';

    const year = new Date().getFullYear();
    const reset_url = `https://myboatonline.com/app/admin/reset-password`;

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
    });

    let mailOptions = {
        from: `"${postData.app_name}" <${mailFrom}>`,
        to: postData.adminEmail,
        subject: "Password Reset Link",
        html: `<!DOCTYPE html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
            <meta charset="UTF-8">
            <title>Welcome to ${postData.app_name}</title>
        </head>
        <body style="margin: 0; padding: 0; font-size:13px; color:#444; font-family:Arial, Helvetica, sans-serif; padding-top:70px; padding-bottom:70px;">
            <table cellspacing="0" cellpadding="0" align="center" width="768" style="margin:0 auto;">
                <tr>
                    <td style="background-color:#ECEFF1; padding:0 70px 40px;">
                        <table cellpadding="0" cellspacing="0" style="width:100%; background-color:#FFFFFF; border-radius:4px;box-shadow:0 0 20px #ccc;margin-top:40px">
                            <tr style="background-color:#188A8B">
                                <td style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">
                                    <img src="${postData.app_logo}" style="border-radius:50%" alt="" width="20%" >
                                    <h2>Forgot Your Password</h2>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:40px 40px;">
                                    <p style="font-size:15px; color:#333333;"> Dear <b> ${postData.adminName}, </b></p>
                                    <p style="font-size:15px; color:#333333;"> <b>Email:</b> ${postData.adminEmail}</p>
                                    <br /><br />
                                    <p style="font-size:15px; color:#333333;">Recently a request was submitted to reset your password. If this was a mistake, just ignore this email.</p>
                                    <p style="font-size:15px; color:#333333;">To reset your password, click the button below:</p>
                                    <br />
                                    <center>
                                        <a href="${reset_url}" style="display: inline-block; padding: 10px 20px; border-radius: 10px; background: #188A8B; color: #fff; text-decoration: none;">
                                            Reset Password
                                        </a>
                                    </center>
                                    <br /><br />
                                    <p style="font-size:15px; color:#333333; font-weight:bold">
                                        Thank you,                    
                                    </p>
                                    <p style="font-size:15px; color:#333333; font-weight:bold">
                                        ${postData.app_name} App Team
                                    </p>
                                    <p style="font-size:15px; color:#333333;">If you cannot view this email properly, please open it in your browser.</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="background-color:#188A8B; padding-bottom:60px;">
                                    <table style="width:100%" border="0" cellspacing="0" cellpadding="0" align="center">
                                        <tr>
                                            <td>     
                                                <div style="margin:0 auto; text-align:center; padding:0 100px">
                                                    <p style="font-size:14px; color:#ffffff; margin-top:40px;">
                                                        &#169; ${year} ${postData.app_name} | All rights reserved.
                                                    </p>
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
        </body>
        </html>`
    };

    try {
        let info = await transporter.sendMail(mailOptions);
        console.log('Message sent: %s', info.messageId);
        return { status: 'yes', reset_url: reset_url };
    } catch (error) {
        console.error('Error occurred while sending email:', error.message);
        return error.message;
    }
}

function mailBodyForgetPassword(postData) {
    const year = new Date().getFullYear();

    const mailBody = `<!DOCTYPE html>
  
      <head>
  
          <meta name="viewport" content="width=device-width, initial-scale=1" />
  
          <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  
          <meta charset="UTF-8">
  
          <title>Welcome to ${postData.app_name}</title>
  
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
  
                                  <img src=${postData.app_logo} alt="" width="20%" >
  
                                  <h2>Forgot Your Password</h2>
  
                                 
  
                              </td>
  
                          </tr>
  
                          <tr><td></td></tr>  
  
                          <tr>
  
                              <td class="content" style="padding:40px 40px;">
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${postData.adminName}, </b></p>
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> <b> Email : </b> ${postData.adminEmail} ,</p>
  
                      <br /><br />
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> </b>Recently a request was submitted to reset a password for your account. if this was a mistake, just ignore this email and nothing will happen. </p>
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> </b>To reset your password, visit the following link </p>
  
                                  <br />
  
                                  <center><button style="border:none">  <a href="https://myboatonline.com/app/admin/resetpassword" style="display: inline-block; padding: 10px 20px; border-radius: 10px; border: none; background: #5E35B1; color: #fff; text-decoration: none; text-align: center;">
  
      Reset Password
  
    </a></button></center>
  
                                  <br /><br />
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">
  
                                  Thank you,                    
  
                                  </p>
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">
  
                                  ${postData.app_name} App Team
  
                                  </p>
                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> </b>If you cannot view this email properly, please open it in your browser </p>
  
                              </td>
  
                          </tr>
  
                          <tr>                
  
                              <td style="background-color:#5E35B1; padding-bottom:60px;">
  
                                  <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">
  
                                  <tr>
  
                                      <td>     
  
                                          <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">
  
                                              <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">
  
                                              &#169;   ${year} ${postData.app_name} |  All right Reserved
  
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

async function contactUsMailer(postData) {

    const mailHost = 'mail.myboatonline.com';

    const mailPort = 465;

    const mailUsername = 'support@myboatonline.com';

    const mailPassword = 'IAXgDLmH-24H@YjR';

    const mailSMTPSecure = 'ssl';

    const mailFrom = 'support@myboatonline.com';

    const year = '2025'

    // const reset_url = "https://myboatonline.com/app/admin/reset-password"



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

        from: "support@myboatonline.com",

        to: postData.userEmail,

        subject: "Contact us mail",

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
        


                                            <tr style="background:#2ab8bc;">



                                                <td class="logo" style="padding:40px 0 30px 0; text-align:center; border-bottom:1px solid #000000;background-color: #2ab8bc;">



                                                    <img src="https://myboatonline.com/app/server/logo/logo.png" alt="" width="15%" height="18%" style="background-color: #e4d7d2; padding:5px">



                                                    <h1 style="color:white;">Contact Us Reply</h1>



                                                </td>



                                            </tr>



                                            <tr><td></td></tr>



                                            <tr>



                                                <td class="content" style="padding:40px 40px;">



                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#060b48; margin-top:0">



                                                    </p>



                                



                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#060b48; margin-top:0">${postData.mailContent}</p>



                                



                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#060b48; margin-top:0">



                                                    Regards,                  



                                                    </p>



                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#060b48; margin-top:0">



                                                    ${postData.fromName}                    



                                                    </p>



                                                </td>



                                            </tr>



                                            <tr>



                                                <td style="background:#2ab8bc; padding-bottom:60px;">



                                                    <table style="width:100%;background-color: #2ab8bc;" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">



                                                        <tr>



                                                            <td>   



                                                                <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">



                                                                    <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#fffcfc; margin-top:40px; line-height:20px;">



                                                                    &#169; ${year} ${postData.fromName} | All right Reserved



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

// for user activation

async function ActivateDeactivateMailUser(email, subject, mailBody) {
    const mailOptions = {
        from: "support@myboatonline.com",

        to: email,

        subject: subject,

        html: mailBody,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        return {
            success: true,

            message: "Email sent successfully.",

            info,
        };
    } catch (error) {
        console.error("Error sending email:", error);

        return {
            success: false,

            message: "Failed to send email.",

            error: error.message,
        };
    }
}

function mailBodyActivateDeactivateUser(postData) {
    const year = new Date().getFullYear();

    const mailBody = `<!DOCTYPE html>
  
      <head>
  
          <meta name="viewport" content="width=device-width, initial-scale=1" />
  
          <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  
          <meta charset="UTF-8">
  
          <title>Welcome to ${postData.app_name}</title>
  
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
  
                          <tr style="background-color:#188A8B">
                              <td class="logo" style="padding:25px 0 30px 0; text-align:center; border-bottom:1px solid #E1E1E1">
  
                                  <img src=${postData.app_logo} alt="" width="20%" >
  
                                  <h2 style="color:#FFFFFF" >Account Informartion</h2>
  
                              </td>
                          </tr>
  
                          <tr><td></td></tr>  
  
                          <tr>
  
                              <td class="content" style="padding:40px 40px;">
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Dear <b> ${postData.userName}, </b></p>
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0"> Your Boat App Account has been ${postData.newStatusMsg} by admin.</p>
  
            
  
                                  <br /><br />
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0; font-weight:bold">
  
                                  Best Regards,                    
  
                                  </p>
  
                                  <p style="font-family:Arial, Helvetica, sans-serif; font-size:15px; color:#333333; margin-top:0;  font-weight:bold">
  
                                  ${postData.app_name} App Team
  
                                  </p>
  
                              </td>
  
                          </tr>
  
                          <tr>                
  
                              <td style="background-color: #188A8B; padding-bottom:60px;">
  
                                  <table style="width:100%" border="0" cellspacing="0" cellpadding="0" class="full-wid" align="center">
  
                                  <tr>
  
                                      <td>     
  
                                          <div style="margin:0 auto; text-align:center; padding:0 100px" class="foot-items">
  
                                              <p style="font-family:Arial, Helvetica, sans-serif; font-size:14px; color:#ffffff; margin-top:40px; line-height:20px;">
  
                                              &#169;   ${year} ${postData.app_name} |  All right Reserved
  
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
                                      <p style="color: #ffffffff">🎉 Congratulations, Your MyBoat Staff Account is Created!</p>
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


async function mailerAccountSubAdminCreate(
    title,
    app_name,
    app_logo,
    SubAdminame,
    SubAdminemail,
    SubAdminpassword,
    link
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
        to: SubAdminemail,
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
                                      <p style="color: #ffffffff"> Congratulations, Your MyBoat Sub-Admin Account is Created!</p>
                                  </td>
                              </tr>
                              <tr>
                                  <td style="padding:40px 40px;">
                                        <p>Dear <b>${SubAdminame}</b>,</p>
                                        <p>We are pleased to inform you that your account has been successfully Created on <b>${app_name}</b>.</p>
                                        <p><b>Your Login Details :</b></p>
                                        <p><b>User Name :</b> ${SubAdminame}</p>
                                        <p><b>Password :</b> ${SubAdminpassword}</p>
                                        <p><b>Email :</b> ${SubAdminemail}</p>
                                        <p><b>Login Link :</b> <a href="${link}" target="_blank">${link}</a></p>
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
        // console.log("Message sent: %s", info.messageId);
        return { status: "yes" };
    } catch (error) {
        console.error("Error occurred while sending email:", error.message);
        return { status: "no", error: error.message };
    }
}


async function mailerAccountOwnerCreate(
    app_name,
    l_name,
    title,
    f_name,
    email,
    password,
    merchant_id,
    owner_company_name,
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
                                      <p style="color: #ffffffff">🎉 Congratulations, Your MyBoat Owner Account is Created!</p>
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
                                        <p><b>Email :</b> ${merchant_id}</p>
                                        <p><b>Email :</b> ${owner_company_name}</p>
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
    mailer,
    contactUsMailer,
    mailBodyActivateDeactivateUser,
    ActivateDeactivateMailUser,
    mailerAccountStaffCreate,
    mailerAccountSubAdminCreate,
    mailerAccountOwnerCreate

}