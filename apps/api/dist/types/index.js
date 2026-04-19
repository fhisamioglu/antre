"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentStatus = exports.KycStatus = exports.OfferStatus = exports.ListingStatus = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole["BUYER"] = "BUYER";
    UserRole["SELLER"] = "SELLER";
    UserRole["ADMIN"] = "ADMIN";
})(UserRole || (exports.UserRole = UserRole = {}));
var ListingStatus;
(function (ListingStatus) {
    ListingStatus["DRAFT"] = "DRAFT";
    ListingStatus["PENDING_REVIEW"] = "PENDING_REVIEW";
    ListingStatus["ACTIVE"] = "ACTIVE";
    ListingStatus["UNDER_OFFER"] = "UNDER_OFFER";
    ListingStatus["SOLD"] = "SOLD";
    ListingStatus["DELISTED"] = "DELISTED";
    ListingStatus["REJECTED"] = "REJECTED";
})(ListingStatus || (exports.ListingStatus = ListingStatus = {}));
var OfferStatus;
(function (OfferStatus) {
    OfferStatus["PENDING"] = "PENDING";
    OfferStatus["ACCEPTED"] = "ACCEPTED";
    OfferStatus["REJECTED"] = "REJECTED";
    OfferStatus["WITHDRAWN"] = "WITHDRAWN";
    OfferStatus["EXPIRED"] = "EXPIRED";
})(OfferStatus || (exports.OfferStatus = OfferStatus = {}));
var KycStatus;
(function (KycStatus) {
    KycStatus["NOT_STARTED"] = "NOT_STARTED";
    KycStatus["PENDING"] = "PENDING";
    KycStatus["IN_REVIEW"] = "IN_REVIEW";
    KycStatus["APPROVED"] = "APPROVED";
    KycStatus["REJECTED"] = "REJECTED";
})(KycStatus || (exports.KycStatus = KycStatus = {}));
var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["PENDING"] = "PENDING";
    PaymentStatus["COMPLETED"] = "COMPLETED";
    PaymentStatus["FAILED"] = "FAILED";
    PaymentStatus["REFUNDED"] = "REFUNDED";
})(PaymentStatus || (exports.PaymentStatus = PaymentStatus = {}));
//# sourceMappingURL=index.js.map