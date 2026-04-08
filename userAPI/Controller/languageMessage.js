



const messages = {
  loginSuccessful: ['Login successful', 'تم تسجيل الدخول بنجاح'],
  msg_empty_param: ['Please send data', 'يرجى إرسال البيانات'],
  userNotRegisterHere: ['You are not registered here', 'أنت غير مسجل هنا'],
  emailAlreadyExists: ['Email address already in use', 'عنوان البريد الإلكتروني مستخدم بالفعل'],
  internalServerError: ['Internal Server Error', 'خطأ في الخادم الداخلي'],
  invalidCredentials: ['Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة'],
  msgDataFound: ['Data Found', 'تم العثور على البيانات'],
  msgDataNotFound: ['Data Not Found', 'لم يتم العثور على بيانات'],
  msgUserNotFound: ['User Not Found', 'المستخدم غير موجود'],
  accountdeactivated: ['Your account has been deactivated by admin', 'تم تعطيل حسابك من قبل المسؤول'],
  profileUpdateSuccessfully: ['Profile updated successfully', 'تم تحديث الملف الشخصي بنجاح'],
  signupSuccessfully: ['Signup successful', 'تم التسجيل بنجاح'],
  otpsend: ['OTP sent successfully', 'تم إرسال رمز التحقق بنجاح'],
  wrongotpsend: ['Wrong/Invalid OTP', 'رمز التحقق غير صحيح أو غير صالح'],
  otpverifysuccess: ['OTP verified successfully', 'تم التحقق من رمز التحقق بنجاح'],
  otpnotverified: ['OTP not verified. Please verify your OTP first', 'لم يتم التحقق من رمز التحقق. يرجى التحقق من رمز التحقق أولاً'],
  passwordUpdatedSuccessfully: ['Password updated successfully', 'تم تحديث كلمة المرور بنجاح'],
  deleteAccount: ['Account deleted successfully', 'تم حذف الحساب بنجاح'],
  contactUsMsg: ['Contact message sent successfully', 'تم إرسال رسالة الاتصال بنجاح'],
  NoPostFound: ['No Post Found', 'لم يتم العثور على منشورات'],
  PostDeleted: ['Post Deleted Successfully', 'تم حذف المنشور بنجاح'],
  CategoryAdded: ['Category Added Successfully', 'تمت إضافة الفئة بنجاح'],
  CategoryDeleted: ['Category Deleted Successfully', 'تم حذف الفئة بنجاح'],
  SubscriptionAdded: ['Subscription Added Successfully', 'تمت إضافة الاشتراك بنجاح'],
  SubscriptionDeleted: ['Subscription Deleted Successfully', 'تم حذف الاشتراك بنجاح'],
  RideAccept: ['Ride accepted successfully', 'تم قبول الرحلة بنجاح'],
  RideReject: ['Ride rejected successfully', 'تم رفض الرحلة بنجاح'],
  RideDetails: ['Ride details fetched successfully', 'تم جلب تفاصيل الرحلة بنجاح'],
  notSamePassword: ['New password cannot be the same as the current password', 'لا يمكن أن تكون كلمة المرور الجديدة مثل الحالية'],

  userNotRegisterHereAdmin: ['You are not register here. Please contact admin', 'أنت غير مسجل هنا. يرجى الاتصال بالمسؤول'],
  msgOtherNotFound: ['Other user not Found', 'لم يتم العثور على مستخدم آخر'],
  accountAlreadyExists: ['account number already exists', 'رقم الحساب موجود بالفعل'],
  addressAddSuccessfully: ['address add successfully..!!', 'تمت إضافة العنوان بنجاح'],
  mobileNotRegistered: ['Mobile number already registered with us.', 'رقم الهاتف مسجل بالفعل لدينا'],
  mobileChangedsuccessfully: ['Mobile number updated successfully.', 'تم تحديث رقم الهاتف بنجاح'],
  mobileInvalid: ['Current mobile is Invalid.', 'رقم الهاتف الحالي غير صالح'],
  failedUpdateMobile: ['Failed to update mobile.', 'فشل تحديث رقم الهاتف'],
  otpResendSuccess: ['Otp resend successfully', 'تم إعادة إرسال رمز التحقق بنجاح'],
  wrongPassword: ['old password wrong...!!', 'كلمة المرور القديمة خاطئة'],
  PasswordNotCorrect: [" password doesn't match", 'كلمة المرور غير متطابقة'],
  forgotNewpasswordUpdate: ['Password updated successfully', 'تم تحديث كلمة المرور بنجاح'],
  newOldPassword: ['Old password not correct', 'كلمة المرور القديمة غير صحيحة'],
  profileImageUpdate: ['profile image update successfully...!!', 'تم تحديث صورة الملف الشخصي بنجاح'],
  updateNewForgetPassword: ['password update successfully...!!', 'تم تحديث كلمة المرور بنجاح'],
  newOldPasswordNotCorrect: ['Old password not correct', 'كلمة المرور القديمة غير صحيحة'],
  bioaddsuccessfully: ['bio added successfully.', 'تمت إضافة السيرة الذاتية بنجاح'],
  wrongotp: ['Wrong/Invalid OTP', 'رمز التحقق غير صحيح أو غير صالح'],
  OtpUpdated: ['otp updated successfully', 'تم تحديث رمز التحقق بنجاح'],
  otpResendUnSuccess: ['error sending otp', 'خطأ في إرسال رمز التحقق'],
  ErrorFindViewCount: ["Sorry, we couldn't find any data to display. Please try again later or check your connection", 'عذرًا، لم نتمكن من العثور على أي بيانات لعرضها. يرجى المحاولة مرة أخرى لاحقًا أو التحقق من اتصالك'],
  AccoundDeleted: ['Your account deleted successfully', 'تم حذف حسابك بنجاح'],
  CategoryAleradyExist: ['Category Already Exist', 'الفئة موجودة بالفعل'],
  CategoryUpdated: ['Category Updated Successfully', 'تم تحديث الفئة بنجاح'],
  SubscriptionExists: ['Subscription Already Exist', 'الاشتراك موجود بالفعل'],
  SubscriptionUpdated: ['Subscription Updated Successfully', 'تم تحديث الاشتراك بنجاح'],
  AnnouncementDeleted: ['Announcement Deleted Successfully', 'تم حذف الإعلان بنجاح'],
  Resolved: ['Resolved', 'تم الحل'],
  ContentUpdated: ['Content Updated Successfully', 'تم تحديث المحتوى بنجاح'],
  EmailSent: ['Email Sent Successfully', 'تم إرسال البريد الإلكتروني بنجاح'],
  RepliedSuccessfully: ['Replied Successfully', 'تم الرد بنجاح'],
  ratingSuccessfully: ['Rating Added Successfully', 'تم الرد بنجاح'],
  ratingUnSuccessfully: ['Rating Added UnSuccessfully', 'تم الرد بنجاح'],

  BrodcastSent: ['Broadcast sent successfully', 'تم إرسال البث بنجاح'],

  AdminProfileUpdated: ['Admin Profile Updated Successfully', 'تم تحديث ملف المسؤول بنجاح'],

  PasswordReset: ['Password reset successfully', 'تم إعادة تعيين كلمة المرور بنجاح'],

  ForgetPasswordMail: ['Forget password email sent successfully', 'تم إرسال بريد إعادة تعيين كلمة المرور بنجاح'],

  NewPasswordCreatedSuccessfully: ['New password created successfully', 'تم إنشاء كلمة مرور جديدة بنجاح'],

  IncorrectPassword: ['Password is incorrect', 'كلمة المرور غير صحيحة'],

  PasswordUpdated: ['Password updated successfully', 'تم تحديث كلمة المرور بنجاح'],

  unfollowSuccessfully: ['Unfollow successfully', 'تم إلغاء المتابعة بنجاح'],

  followSuccessfully: ['Follow successfully', 'تم المتابعة بنجاح'],

  ListingAdded: ['Listing added successfully', 'تمت إضافة القائمة بنجاح'],

  ErrorUpdatingdetails: ['Error updating details', 'خطأ في تحديث التفاصيل'],

  DetailsUpdatedSuccessfully: ['Details Updated Successfully', 'تم تحديث التفاصيل بنجاح'],

  InvalidPassword: ['Password is invalid', 'كلمة المرور غير صالحة'],

  InvalidPromoCode: ['Invalid Promo code', 'رمز الترويج غير صالح'],

  PromoCodeApplied: ['Promo code applied', 'تم تطبيق رمز الترويج'],

  subscriptionsuccessfully: ['Subscription purchased successfully', 'تم شراء الاشتراك بنجاح'],

  FailedSubscription: ['Subscription purchase failed', 'فشل شراء الاشتراك'],

  AccountDeletedsuccessfully: ['Your account deleted successfully', 'تم حذف حسابك بنجاح'],

  FailedDeletingAccount: ['Account has not deleted , please try again', 'لم يتم حذف الحساب، يرجى المحاولة مرة أخرى'],

  DocumentAdded: ['Documents added successfully', 'تمت إضافة المستندات بنجاح'],

  NoRides: ['No rides found', 'لم يتم العثور على رحلات'],

  RideData: ['Ride data not found', 'لم يتم العثور على بيانات الرحلة'],

  RouteDetailsNotFound: ['Routes details not found', 'لم يتم العثور على تفاصيل المسارات'],

  RoutesDetails: ['Routes details fetched successfully', 'تم جلب تفاصيل المسارات بنجاح'],

  ErrorUpdatingStatus: ['Error updating status', 'خطأ في تحديث الحالة'],

  mobileExist: ['Mobile is already exist', 'رقم الهاتف موجود بالفعل'],

  currentNotCorrect: ['Current password is not correct', 'كلمة المرور الحالية غير صحيحة'],

  signupDone: ['Profile created successfully', 'تم إنشاء الملف الشخصي بنجاح'],

  signupError: ['Profile has not been created, please try again', 'لم يتم إنشاء الملف الشخصي، يرجى المحاولة مرة أخرى'],

  StaffAddError: ['Staff not added, please try again after some time.', 'لم يتم إضافة الموظف، يرجى المحاولة مرة أخرى لاحقًا'],

  StaffAdded: ['Staff details added successfully.', 'تمت إضافة تفاصيل الموظف بنجاح'],

  StaffUpdateError: ['Error updating staff detail. Please try again after some time.', 'خطأ في تحديث تفاصيل الموظف. يرجى المحاولة مرة أخرى لاحقًا'],

  StaffDeleteError: ['Error deleting staff detail. Please try again after some time.', 'خطأ في حذف تفاصيل الموظف. يرجى المحاولة مرة أخرى لاحقًا'],

  StaffUpdated: ['Staff detail updated successfully.', 'تم تحديث تفاصيل الموظف بنجاح'],

  StaffDelete: ['Staff detail deleted successfully.', 'تم حذف تفاصيل الموظف بنجاح'],

  boatExist: ['Boat already exist.', 'القارب موجود بالفعل'],

  boatError: ['Error adding boat details. please try again later.', 'خطأ في إضافة تفاصيل القارب. يرجى المحاولة مرة أخرى لاحقًا'],

  boatInsert: ['Boat added successfully.', 'تمت إضافة القارب بنجاح'],

  boatUpdateError: ['Error updating boat details. Please try again after some time.', 'خطأ في تحديث تفاصيل القارب. يرجى المحاولة مرة أخرى لاحقًا'],

  ProfileError: ['Error updating profile details. Please try again after some time.', 'خطأ في تحديث تفاصيل الملف الشخصي. يرجى المحاولة مرة أخرى لاحقًا'],

  ProfileUpdated: ['Profile details updated successfully.', 'تم تحديث تفاصيل الملف الشخصي بنجاح'],

  boatUpdated: ['Boat details updated successfully.', 'تم تحديث تفاصيل القارب بنجاح'],

  BoatDeleteError: ['Error deleting staff detail. Please try again after some time.', 'خطأ في حذف تفاصيل الموظف. يرجى المحاولة مرة أخرى لاحقًا'],

  BoatDeleted: ['Boat deleted successfully.', 'تم حذف القارب بنجاح'],

  TripAdded: ['Trip added successfully.', 'تمت إضافة الرحلة بنجاح'],

  TripNameAlready: ['Trip name already exist.', 'اسم الرحلة موجود بالفعل'],

  TripDetailsUpdated: ['Trip details updated successfully.', 'تم تحديث تفاصيل الرحلة بنجاح'],

  tripDeleteError: ['Error deleting trip detail. Please try again after some time.', 'خطأ في حذف تفاصيل الرحلة. يرجى المحاولة مرة أخرى لاحقًا'],

  tripDeletesuccessfully: ['Trip deleted successfully.', 'تم حذف الرحلة بنجاح'],

  BoatUnavailability: ['Boat unavailability added successfully.', 'تمت إضافة عدم توفر القارب بنجاح'],

  ContactUsSend: ['Thank you for contact, we will get back to you soon.', 'شكرًا على تواصلك، سنعود إليك قريبًا'],

  ContactNotSend: ['Message has not been sent, please try again', 'لم يتم إرسال الرسالة، يرجى المحاولة مرة أخرى'],

  TripBookingError: ['Request timed out. Please try again after some time.', 'انتهت مهلة الطلب. يرجى المحاولة مرة أخرى لاحقًا'],

  TripBookedSuccessfully: ['Your trip has been booked successfully!', 'تم حجز رحلتك بنجاح!'],

  favouriteSuccessfully: ['Favourite successfully', 'تم الإضافة إلى المفضلة بنجاح'],

  unfavouriteSuccessfully: ['UnFavourite successfully', 'تم الإضافة إلى المفضلة بنجاح'],

  DeleteAllNotification: ['All notification deleted successfully', 'تم حذف جميع الإشعارات بنجاح'],

  DeleteNotification: ['Notification deleted successfully', 'تم حذف الإشعار بنجاح'],
  bookingAddedsuccessfully: ["Booking Added Successfully", "تمت إضافة الحجز بنجاح"],
  bookingAddedUnsuccessfully: ["Booking Added UnSuccessfully", "فشل في إضافة الحجز"],
  bookingAlredyExists: ["Booking Already Exist", "الحجز موجود بالفعل"],
  ticketCountExceeds: ["Ticket count must be less than max people", "يجب أن يكون عدد التذاكر أقل من الحد الأقصى للأشخا"],
  msgtripCancelled: ["Trip Cancelled Successfully", "تم إلغاء الرحلة بنجاح"],
  activityNotFound: ["Activity not found", "النشاط غير موجود"],
  couponExpired: ["Coupon Expired", ""],
  tripAlreadyCancelled: ["Trip Already Cancelled", "تم إلغاء الرحلة بالفعل"],
  bookingNotFound: ["Booking Not found", "لم يتم العثور على الحجز"],
  notificationDelete: ["Notification Deleted Successfully", "تم حذف الإشعار بنجاح"],
  couponNotFound: ["Coupon Not Found", "لم يتم العثور على القسيمة"],
  couponNotApplicable: ["Coupon Not Applicable for this trip", "القسيمة غير قابلة للتطبيق"],
  couponNotApplicableProperty: ["Coupon Not Applicable for this property", "القسيمة غير قابلة للتطبيق"],
  couponValid: ["Coupon Valid", "القسيمة صالحة"]
};

module.exports = messages;