var express = require("express");

const upload = require("../Controller/multer");

const managerController = require("../Controller/manager_controller");
const adminController = require("../Controller/admin_controller");

var router = express.Router();

//Cron JOb
router.post(
  "/update_coupon_status",
  upload.none(),
  managerController.UpdateCouponStatus,
);

// User Router
router.post("/sign_in", upload.none(), adminController.adminLogin);
router.post(
  "/forgot_password",
  upload.none(),
  adminController.forgotPasswordResetLink,
);
router.post(
  "/forgot_password_change_password",
  upload.none(),
  adminController.changeAdminPassword,
);

// Fetch Content
router.get("/fetch_content", adminController.fetchcontent);
router.post("/update_content", upload.none(), adminController.updateContent);
router.get("/fetch_admin_profile", adminController.getAdminProfile);
router.post(
  "/update_admin_password",
  upload.none(),
  adminController.updateAdminPassword,
);
router.post(
  "/edit_admin_profile",
  upload.single("image"),
  adminController.editAdminProfile,
);
router.get("/fetch_all_rating_review", adminController.fetchAllRatingReview)
router.get("/fetch_all_property_rating_review", adminController.fetchAllPropertyRatingReview)
router.get("/fetch_all_user_property_rating_review", adminController.fetchUserPropertyRatingReview)
router.post("/delete_ratings", upload.none(), adminController.deleteRating);
router.get("/fetch_all_Coupon", adminController.fetchAllCoupon);
router.post(
  "/delete_coupon_code",
  upload.none(),
  adminController.deleteCouponCode,
);

// Manage controller
router.get("/get_user_count", managerController.dashboardCount);
router.get("/get_manage_users", managerController.FetchAllUsers);
router.post(
  "/activate_deactivate_user",
  upload.none(),
  managerController.ActivateDeactivateUser,
);
router.get("/view_user_by_id", managerController.viewUserById);
router.get("/fetch_user_trip_details", managerController.fetchUserTripDetails)
router.get("/fetch_deleted_users", managerController.fetchAllDeletedUsers);
router.get("/get_all_owners", managerController.FetchAllOwners);
router.post("/add_owner", upload.single("image"), managerController.addOwner);
router.post("/delete_owner", upload.none(), managerController.deleteOwner);
router.post(
  "/activate_deactivate_owner",
  upload.none(),
  managerController.activateDeactivateOwner,
);
router.get("/fetch_owner_by_id", managerController.fetchOwnerById);
router.post("/edit_owner", upload.single("image"), managerController.editOwner);
router.get("/fetch_owner_related_data", managerController.fetchOwnerData);
router.get("/fetch_boat_data", managerController.fetchBoatData);
router.get("/fetch_boat_data_by_id", managerController.fetchBoatDataByUserId);
router.get(
  "/fetch_boat_data_by_trip",
  managerController.fetchBoatsWithTripsByUserId,
);
router.get("/fetch_deleted_owner", managerController.fetchDeletedOwners);
router.get("/fetch_all_staff", managerController.fetchAllStaff);
router.get("/fetch_deleted_staff", managerController.fetchDeletedStaff);
router.get("/view_staff_by_id", managerController.viewStaffById);
router.get("/view_staff_detail", managerController.viewStaffByIdAdmin);
router.get(
  "/fetch_staff_trips_unavailability",
  managerController.fetchStaffData,
);
router.get("/fetch_all_role", managerController.fetchAllRole);
router.get("/fetch_role_by_id", managerController.fetchRoleById);
router.post("/add_role", upload.none(), managerController.addRole);
router.post("/delete_role", upload.none(), managerController.deleteRole);
router.post("/edit_role", upload.none(), managerController.editRole);
router.get("/fetch_banner", managerController.fetchBanner);
router.post("/delete_banner", upload.none(), managerController.deleteBanner);
router.post("/add_banner", upload.single("image"), managerController.addBanner);
router.post(
  "/edit_banner",
  upload.single("image"),
  managerController.editBanner,
);
router.get("/fetch_coutry_list", managerController.fetchCountry);
router.post("/delete_country", upload.none(), managerController.deleteCountry);
router.post("/add_country", upload.none(), managerController.addCountry);
router.post("/edit_country", upload.none(), managerController.editCountry);
router.get("/fetch_city_list", managerController.fetchCityList);
router.get("/fetch_city_for_trip_list", managerController.fetchCityListTrip);
router.post("/add_city", upload.single("city_image"), managerController.addCity)
router.post("/edit_city", upload.single("city_image"), managerController.editCity)
router.post("/delete_city", upload.none(), managerController.deleteCity);
router.get("/fetch_trip_type", managerController.fetchTripType);
router.post(
  "/add_trip_type",
  upload.fields([{ name: "image" }, { name: "vector_image" }]),
  managerController.addTripType,
);
router.post(
  "/edit_trip_type",
  upload.fields([{ name: "image" }, { name: "vector_image" }]),
  managerController.editTripType,
);
router.get("/fetch_trip_type_by_id", managerController.fetchTripTypeById);
router.post(
  "/delete_trip_type",
  upload.none(),
  managerController.deleteTripType,
);
router.post("/add_coupon_code", upload.none(), managerController.addCouponCode);
router.post(
  "/edit_coupon_code",
  upload.none(),
  managerController.editCouponCode,
);
router.get("/fetch_all_trips", managerController.fetchAllTrips);
router.get("/fetch_trip_by_Id", managerController.fetchTripById);
router.get("/fetch_trip_items_by_Id", managerController.fetchTripItemsById);
router.get(
  "/fetch_destination_details",
  managerController.getDestinationdetails,
);
router.post(
  "/delete_destination",
  upload.none(),
  managerController.deleteDestination,
);
router.post(
  "/add_destination",
  upload.single("image"),
  managerController.addDestination,
);
router.post(
  "/edit_destination",
  upload.single("image"),
  managerController.editDestination,
);
router.get(
  "/get_destination_by_id",
  managerController.getDestinationdetailsById,
);

router.get("/fetch_food_category", managerController.fetchFoodCategory);
router.post(
  "/delete_food_category",
  upload.none(),
  managerController.deleteFoodCategory,
);
router.post(
  "/add_food_category",
  upload.none(),
  managerController.addFoodCategory,
);
router.post(
  "/edit_food_category",
  upload.none(),
  managerController.editFoodCategory,
);
router.get(
  "/fetch_food_category_by_id",
  managerController.fetchFoodCategoryById,
);
router.get(
  "/fetch_food_sub_category",
  managerController.getFoodSubCategorydetails,
);
router.post(
  "/add_food_sub_category",
  upload.single("image"),
  managerController.addFoodSubCategory,
);
router.post(
  "/delete_food_sub_category",
  upload.none(),
  managerController.deleteFoodSubCategory,
);
router.get(
  "/fetch_food_sub_category_by_id",
  managerController.fetchfoodSubCategoryById,
);
router.post(
  "/edit_food_sub_category",
  upload.single("image"),
  managerController.editFoodSubCategory,
);
router.get("/fetch_equipment", managerController.getEquipmentdetails);
router.post(
  "/add_equipment",
  upload.single("image"),
  managerController.addEquipment,
);
router.post(
  "/delete_equipment",
  upload.none(),
  managerController.deleteEquipment,
);
router.post(
  "/edit_equipment",
  upload.single("image"),
  managerController.editEquipment,
);
router.get("/fetch_equipment_by_id", managerController.fetchEquipmentById);
router.get("/fetch_activity_details", managerController.fetchActivityDetails);
router.post(
  "/delete_activity",
  upload.none(),
  managerController.deleteActivity,
);
router.get("/fetch_activity_by_id", managerController.fetchActivityById);
router.post(
  "/add_activity",
  upload.single("image"),
  managerController.addActivity,
);
router.post(
  "/edit_activity",
  upload.single("image"),
  managerController.editActivity,
);
router.get("/fetch_commission", managerController.fetchCommission);
router.post(
  "/update_commission",
  upload.none(),
  managerController.updateCommission,
);
router.get("/fetch_earning", managerController.fetchEarning);
router.get("/fetch_booking", managerController.fetchBooking);
router.get("/fetch_user_ratings", managerController.fetchUserRatings);

router.get("/get_contact_us_details", managerController.getContactUsDetails);
router.post(
  "/get_contact_us_reply",
  upload.none(),
  managerController.getContactUsReply,
);
router.post("/send_reply", upload.none(), managerController.sendReply);
router.get(
  "/get_user_analytics_report",
  managerController.getUserAnalyticalReports,
);
router.get(
  "/get_earning_analytics_report",
  managerController.getEarningAnalyticalReports,
);
router.get(
  "/get_owner_analytics_report",
  managerController.getOwnerAnalyticalReports,
);
router.get(
  "/get_trip_analytics_report",
  managerController.getTripAnalyticalReports,
);
router.post(
  "/user_tabular_report",
  upload.none(),
  managerController.getUserTabularList,
);
router.post(
  "/trip_tabular_report",
  upload.none(),
  managerController.getTripTabularList,
);
router.post(
  "/earning_tabular_report",
  upload.none(),
  managerController.getEarningTabularList,
);

router.post(
  "/promotion_tabular_report",
  upload.none(),
  managerController.promotionTabularList,
);

router.post(
  "/owner_tabular_report",
  upload.none(),
  managerController.getOwnerTabularList,
);
router.post(
  "/staff_tabular_report",
  upload.none(),
  managerController.staffTabularList,
);
router.get(
  "/get_staff_analytics_report",
  managerController.getStaffAnalyticalReports,
);

// Client Bug API
router.post(
  "/add_staff_by_admin_side",
  upload.single("image"),
  managerController.addStaffByAdminSide,
);
router.post(
  "/edit_staff_by_admin_side",
  upload.single("image"),
  managerController.editStaffByAdminSide,
);
router.post(
  "/delete_staff_by_admin_side",
  upload.single("image"),
  managerController.deleteStaffByAdminSide,
);
router.post(
  "/add_boat_admin_side",
  upload.none(),
  managerController.addBoatsByAdmin,
);
router.get("/get_boat_detail", managerController.getBoatDetail);
router.post("/edit_boat_admin_side", upload.none(), managerController.editBoat);
router.post(
  "/delete_boat_admin_side",
  upload.none(),
  managerController.deleteBoat,
);

router.post(
  "/add_trip",
  upload.fields([{ name: "image" }, { name: "coverImage" }]),
  managerController.addTrip,
);

router.get("/view_trip_details", managerController.viewTripDetails);

router.get(
  "/Check_trip_details_for_testing",
  managerController.viewTripDetailsForTesting,
);

router.post("/delete_trip", upload.none(), managerController.deleteTrip);
router.post(
  "/edit_trip",
  upload.fields([{ name: "image" }, { name: "mainImage" }]),
  managerController.editTrip,
);
router.get("/fetch_subadmin_details", managerController.fetchSubAdmin);
router.get("/fetch_subadmin_by_id", managerController.fetchSubAdminById);
router.post(
  "/add_subadmin",
  upload.single("image"),
  managerController.addSubAdmin,
);
router.post(
  "/edit_subadmin",
  upload.single("image"),
  managerController.editSubAdmin,
);
router.post(
  "/delete_subadmin",
  upload.none(),
  managerController.deleteSubAdmin,
);
router.post(
  "/delete_trip_image",
  upload.none(),
  managerController.deleteTripImage,
);
router.post(
  "/add_unavailability",
  upload.none(),
  managerController.addUnavailability,
);
router.get(
  "/fetch_unavailability",
  upload.none(),
  managerController.viewUnavailability,
);
router.post(
  "/edit_unavailability",
  upload.none(),
  managerController.editUnavailability,
);
router.post(
  "/delete_unavailability",
  upload.none(),
  managerController.deleteUnavailability,
);
router.post(
  "/send_notification",
  upload.single("image"),
  managerController.sentNotification,
);
router.post(
  "/get_all_broadcast_message",
  upload.none(),
  managerController.getAllBroadcastMessage,
);
router.get("/get_all_addons", managerController.getAllAddOns);
router.post("/add_addons", upload.single("image"), managerController.addAddOns);
router.post(
  "/edit_addons",
  upload.single("image"),
  managerController.editAddons,
);
router.post("/delete_addons", upload.none(), managerController.deleteAddOns);

router.get(
  "/get_addons_subcategory",
  managerController.getAllAddOnsSubCategory,
);
router.post(
  "/add_addons_subcategory",
  upload.single("image"),
  managerController.addAddOnsSubCategory,
);
router.post(
  "/edit_addons_subcategory",
  upload.single("image"),
  managerController.editAddonsSubCategory,
);

router.post(
  "/delete_addons_subcategory",
  upload.none(),
  managerController.deleteAddOnsSubcategory,
);
router.get(
  "/fetch_sub_addons_by_id",
  managerController.fetchAddOnSubCategoryById,
);
router.get("/fetch_view_trip_addons", managerController.fetchViewTripAddons);
router.get("/get_owner_trip", upload.none(), managerController.getOwnerTrips);

router.get("/get_faq", managerController.FetchFAQ);
router.post("/add_faq", upload.none(), managerController.AddFAQ);
router.post("/edit_faq", upload.none(), managerController.EditFAQ);
router.post("/delete_faq", upload.none(), managerController.DeleteFaq);
router.get("/get_faq_by_id/:faq_id", managerController.ViewFAQById);
router.get("/get_rating_by_id", managerController.getRatingById);
router.get("/fetch_booking_by_user", managerController.fetchBookingByuser);
router.get("/check_coupon_code", managerController.checkCoupon);

router.post(
  "/add_advertisement_property_admin",
  upload.fields([{ name: "image" }, { name: "coverImage" }]),
  managerController.addAdvertisementPropertyByAdmin,
);

router.post(
  "/edit_advertisement_property_admin",
  upload.fields([{ name: "image" }, { name: "coverImage" }]),
  managerController.editAdvertisementPropertyByAdmin,
);

router.get("/get_all_amenities", managerController.getAllAmenities);
router.get(
  "/view_property_advertisements",
  managerController.ViewPropertyAdvertisement,
);
router.get("/fetch_property_data_by_id", managerController.getAllProperty)

router.post("/add_property", upload.none(), managerController.addProperty)
router.post("/edit_property", upload.none(), managerController.editProperty)
router.post("/delete_property", upload.none(), managerController.deleteProperty)
router.get("/get_all_owner_advertisements", managerController.getAllOwnerAdvertisements)
router.get("/view_property_by_id", managerController.viewPropertyById)
router.get("/get_unavailability_admin", managerController.getUnavailability)
router.get("/get_all_property_booking", managerController.getAllPropertyBooking)
router.get("/get_all_property_advertisement", managerController.getAllPropertyAdvertisements)
router.get("/get_property_ads", managerController.getPropertyAds)
router.get("/get_all_property_type", managerController.getAllPropertyTypes)
router.post("/delete_property_type", upload.none(), managerController.deletePropertyType)
router.post(
  "/add_property_type",
  upload.fields([
    { name: "property_type_image", maxCount: 1 },
    { name: "vector_image", maxCount: 1 }
  ]),
  managerController.addPropertyType
)

router.post(
  "/edit_property_type",
  upload.fields([
    { name: "property_type_image", maxCount: 1 },
    { name: "vector_image", maxCount: 1 }
  ]),
  managerController.editPropertyType
)
router.get("/fetch_user_property_booking", managerController.fetchUserPropertyBookingDetails)


module.exports = router;
