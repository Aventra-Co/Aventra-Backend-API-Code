const express = require("express");
const router = express.Router();
const upload = require("../Controller/multer");
const { verifyToken } = require("../Controller/VerifyToken");
const UserController = require("../Controller/userController");
const paymentController = require("../Controller/paymentController");
const ManageAllController = require("../Controller/ManageAllController");
const { getNotification } = require("../Controller/notification");
// const { PaymentAPI, paymentCallback } = require('../Controller/paymentController');
// user controller
router.post("/sign_up", upload.none(), UserController.signUp);
router.post("/create_payment", upload.none(), paymentController.PaymentAPI);
// router.post("/payment-callback", upload.none(), UserController.paymentCallback);
router.post("/otp_verify", upload.none(), UserController.otpVerify);
router.post("/otp_resend", upload.none(), UserController.otpResend);
router.post("/forgot_password", upload.none(), UserController.forgotPassword);
router.post(
  "/forgot_password_resend_otp",
  upload.none(),
  UserController.forgotPasswordResendOtp
);
router.post(
  "/forgot_password_otp_verify",
  upload.none(),
  UserController.forgotPasswordOtpVerify
);
router.post(
  "/forgot_change_password",
  upload.none(),
  UserController.ForgotchangePassword
);
router.post("/social_login_user", upload.none(), UserController.socialLogin);
router.post("/sign_in", upload.none(), UserController.signIn);
router.get("/validate_apple", upload.none(), UserController.validateAppleId);
router.post(
  "/edit_user_profile",
  upload.single("image"),
  UserController.editProfile
);

router.get("/PaymentSuccess", paymentController.paymentSuccess);
router.get("/PaymentFailure", paymentController.paymentFailure);
router.get("/finalFailure", paymentController.finalFailure);
router.get("/finalSuccess", paymentController.paymentSuccess);

router.get("/fetch_country_list", ManageAllController.fetchCountry);
router.get("/fetch_city_by_country", ManageAllController.fetchCity);
router.get("/home_page_api", ManageAllController.homePageAPI);
router.get("/view_all_destinations", ManageAllController.viewAllDestination);
router.get("/view_all_boats", ManageAllController.viewAllBoats);
router.get("/fetch_trip_according_boat", ManageAllController.fetchTripByBoat);
router.get(
  "/fetch_trip_according_destination_activity",
  ManageAllController.fetchTripByDestinationActivity
);
router.post("/change_password", upload.none(), UserController.changePassword);
router.post(
  "/delete_user_account",
  upload.none(),
  UserController.deleteUserAccount
);
router.post("/contact_us", upload.none(), ManageAllController.addContactUs);
router.get("/get_all_content", ManageAllController.getContent);
router.get("/get_content_by_id", ManageAllController.getContentById);
router.get("/view_trip_by_id", ManageAllController.viewTripById);
router.get("/get_all_food_category", ManageAllController.getAllFoodCategroy);
router.get("/fetch_food_by_category_id", ManageAllController.fetchfoodById);
router.get("/fetch_time_slots", ManageAllController.fetchTimeSlots);
router.post("/trip_booking", upload.none(), ManageAllController.tripBooking);
router.get("/fetch_my_booking", ManageAllController.fetchMyBookings);
router.get("/check_tickets_availibility", ManageAllController.checkAvailableTickets);
router.get("/get_faqs", ManageAllController.getFaq);
router.post("/add_favourite", upload.none(), ManageAllController.addFavourite);
router.get("/my_favourite", ManageAllController.myFavourite);
router.get("/get_all_notifications", upload.none(), getNotification);
router.post(
  "/clear_all_notification",
  upload.none(),
  ManageAllController.clearAllNotifications
);
router.post(
  "/delete_single_notification",
  upload.none(),
  ManageAllController.deleteSingleNotification
);
router.post("/add_rating", upload.none(), ManageAllController.addRating);
router.get("/get_destination", ManageAllController.getAllDestination);
router.get(
  "/get_activity_by_destinations",
  ManageAllController.getAllActivitiesByDestination
);
router.get("/get_activity", ManageAllController.getAllActivity);
router.get("/get_pickup_point", ManageAllController.getPickupPoint);
router.get("/get_addons", ManageAllController.getAddons);
router.get("/view_booking_details", ManageAllController.viewBookingDetails);
router.get("/get_trip_addon", ManageAllController.getTripAddonController);
router.get("/get_activity_list", ManageAllController.getAllActivityList);
router.get(
  "/get_filter_booking",
  ManageAllController.filterTripBookingByTriptypeId
);
router.post(
  "/cancel_trip",
  upload.none(),
  ManageAllController.cancelTripStatus
);
router.get("/get_all_pickup_points", ManageAllController.getAllPickupPoints);
router.get("/check_availability_slots", ManageAllController.checkAvailableSlots);
router.get("/downloadApp", ManageAllController.downloadApp);
router.get("/deepLink", ManageAllController.shareTrip);
router.get("/update_booking_status", ManageAllController.updateBookingStatus);
router.get("/get_user_trip_history", ManageAllController.getHistoryUser);
router.post(
  "/file_upload_user",
  upload.single("image"),
  ManageAllController.fileUpload
);
router.get(
  "/get_available_slot_status",
  ManageAllController.getAvailableSlotStatus
);
router.get(
  "/check_coupon_discount",
  upload.none(),
  ManageAllController.checkCouponDiscount
);
router.get("/get_admin_number", ManageAllController.getAdminNumber);
router.post(
  "/user_chat_status",
  upload.none(),
  ManageAllController.userChatStatus
);
router.get("/get_active_status", ManageAllController.getActiveStatus);
router.get("/get_all_ratings_user", ManageAllController.getAllRatingUser);
router.get("/get_trip_status", ManageAllController.getTripStatus);
router.post("/send_reminder_emails", upload.none(), ManageAllController.sendReminderEmails);


module.exports = router;
