const express = require('express');
const router = express.Router();
const upload = require('../Controller/multer');
const { verifyToken } = require("../Controller/VerifyToken")
const UserController = require('../Controller/userController');
const ManageAllController = require('../Controller/ManageAllController');
const { getNotification, deleteSingleNotification, deleteAllNotification, getNotificationCount } = require('../Controller/notification');
// Owner controller 
router.post('/sign_in', upload.none(), UserController.signIn);
router.post('/forgot_password', upload.none(), UserController.forgotPassword);
router.post('/forgot_password_resend_otp', upload.none(), UserController.forgotPasswordResendOtp);
router.post('/forgot_password_otp_verify', upload.none(), UserController.forgotPasswordOtpVerify);
router.post('/forgot_change_password', upload.none(), UserController.forgotChangePassword);
router.post('/change_password', upload.none(), verifyToken, UserController.changePassword);
router.post('/delete_account', upload.none(), verifyToken, UserController.deleteUserAccount);
router.post('/contact_us', upload.none(), verifyToken, UserController.contactUsWithAdmin);
router.get('/get_all_content', ManageAllController.getContent);
router.get('/get_content_by_id', ManageAllController.getContentById);
router.post('/edit_profile', verifyToken, upload.single('image'), UserController.editProfile);
router.get('/home_page_api', ManageAllController.homePageAPI);
router.get('/get_history', ManageAllController.getHistory);
router.post('/add_boat', upload.single('boat_image'), ManageAllController.addBoat);
router.post('/edit_boat', upload.single('boat_image'), ManageAllController.editBoat);
router.post('/delete_boat', upload.none(), ManageAllController.deleteBoat);
router.get('/fetch_all_boats', ManageAllController.fetchAllBoats);
router.post('/add_trip', upload.fields([{ name: 'image' }, { name: 'coverImage' }]), ManageAllController.addTrip);
router.get("/get_addons", ManageAllController.getAddons)
// router.get('/get_trip_details', ManageAllController.viewTripDetails);
router.post('/edit_trip', upload.fields([{ name: 'image' }, { name: "coverImage" }]), ManageAllController.editTrip);
router.post('/delete_trip', upload.none(), ManageAllController.deleteTrip);
router.get('/view_trip_details', ManageAllController.viewTripDetails);
router.get('/get_trip_details', ManageAllController.getTripDetails);
router.get("/get_desctination", ManageAllController.getDestinaton);
// ------------------------------------------------------------

router.post('/sign_up', upload.none(), UserController.signUp);
router.post('/otp_verify', upload.none(), UserController.otpVerify);
router.post('/otp_resend', upload.none(), UserController.otpResend);
router.post('/change_mobile_number', upload.none(), UserController.changeMobile);
router.post('/add_staff', upload.single('image'), UserController.addStaff);
router.get('/get_all_staff', UserController.getAllStaff);
router.post('/edit_staff_details', upload.single('image'), UserController.editStaffDetails);
router.post('/delete_staff', upload.none(), UserController.deleteStaff);
router.get('/view_profile', UserController.viewProfile);
// Manage All controller APIs
router.get('/fetch_country_list', ManageAllController.fetchCountry);
router.get('/fetch_city_by_country', ManageAllController.fetchCity);
router.get('/fetch_role', ManageAllController.fetchRoles);
router.get('/fetch_trip_type', ManageAllController.fetchTripType);
router.get('/fetch_equipment', ManageAllController.fetchEquipments);
router.get('/fetch_food_sub_category', ManageAllController.fetchFoodSubCategory);
router.get('/fetch_activity', ManageAllController.fetchActivity);
router.get('/fetch_destinations', ManageAllController.fetchDestinations);
router.get('/get_all_trips', ManageAllController.getAllTrips);
router.post('/add_unavailabilty', upload.none(), ManageAllController.addUnavailability);
router.get("/get_unavailabilty_date", ManageAllController.getUnavailabiltyDate);
router.get("/get_unavailabilty_by_date", ManageAllController.getUnavailabilty);
router.get('/get_all_ratings', ManageAllController.getAllRatings)
router.get('/get_all_property_ratings', ManageAllController.getAllPropertyRatings)
router.get('/view_rating', ManageAllController.viewRating);
router.get('/get_wallet_details', ManageAllController.getWalletDetails);
router.get('/view_booking_details', ManageAllController.viewBookingDetails);
router.get('/get_all_notifications', upload.none(), getNotification);
router.post('/delete_single_notifications', upload.none(), deleteSingleNotification);
router.post('/delete_all_notifications', upload.none(), deleteAllNotification);
router.post('/cancel_trip_owner', upload.none(), ManageAllController.cancelTripStatusOwner)
router.get('/get_notifications_count', getNotificationCount)
router.post("/delete_unavailabilty", upload.none(), ManageAllController.deleteUnavailabilty)
router.post("/delete_property_unavailabilty", upload.none(), ManageAllController.deletePropertyUnavailability)
router.post("/add_to_calender", upload.none(), ManageAllController.addToCalander)
router.get("/get_calender_date", ManageAllController.getCalendarDates)
router.get("/get_selected_trips", ManageAllController.getSelectedTrips)
router.post('/file_upload_owner', upload.single('image'), ManageAllController.fileUpload);
// router.post("/create_slot",upload.none(),ManageAllController.createSlots);
router.get("/get_all_trip_types", ManageAllController.getAllTripTypes);
router.post("/user_chat_status", upload.none(), ManageAllController.userChatStatus)
router.get("/check_coupon_exist", ManageAllController.checkCouponCode)
router.get("/get_active_status", ManageAllController.getActiveStatus)
router.get("/get_boats_by_availability", ManageAllController.getBoatsByAvailability)

//============================= phase 2 =======================================
router.post("/add_property", upload.none(), ManageAllController.addProperty)
router.post("/edit_property", upload.none(), ManageAllController.editProperty)
router.post("/delete_property", upload.none(), ManageAllController.deleteProperty)
router.get("/get_all_owner_properties", ManageAllController.getAllOwnerProperties)

router.post(
  '/add_advertisement_property',
  upload.fields([{ name: 'image' }, { name: 'coverImage' }]),
  ManageAllController.addAdvertisementProperty
)
router.post(
  '/edit_advertisement_property',
  upload.fields([{ name: 'image' }, { name: 'coverImage' }]),
  ManageAllController.editAdvertisementProperty
)


router.get("/get_property_type", ManageAllController.getPropertyType)
router.post("/delete_advertisement_property", upload.none(), ManageAllController.deleteAdvertisementProperty)
router.get("/get_all_owner_advertisements", ManageAllController.getAllOwnerAdvertisements)
router.get("/view_owner_advertisements", ManageAllController.ViewPropertyAdvertisement)
router.get("/get_all_amenities", ManageAllController.getAllAmenities)
router.get("/get_owner_property_booking", ManageAllController.getOwnerPropertyBookings)
router.get("/get_property_history_booking", ManageAllController.getOwnerPropertyHistoryBookings)
router.get("/view_property_booking_by_bookingid", ManageAllController.viewOwnerPropertyBooking)

module.exports = router;

