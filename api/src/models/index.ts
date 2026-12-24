import { HELP_REASONS, KINDS, PEOPLE_RANGES } from "@paani/shared";
import { model, Schema, type HydratedDocument, type InferSchemaType } from "mongoose";
import { tenantPlugin } from "../lib/tenant";

const { ObjectId } = Schema.Types;
// Tenant collections mein yeh lazmi hai. tenantPlugin is ke baghair wali query rok deta hai.
const orgId = { type: ObjectId, ref: "Organization", required: true, immutable: true } as const;
const kind = { type: String, enum: KINDS, required: true } as const;

// ---------- Organizations aur log ----------

const problemSchema = new Schema(
  {
    key: { type: String, required: true },
    kind,
    label: { type: String, required: true },
    title: { type: String, required: true },
    labelUr: { type: String, default: "" },
    targetHours: { type: Number, required: true, min: 1 },
    isUnsafe: { type: Boolean, default: false },
    routing: { type: String, enum: ["auto", "manager_only"], default: "auto" },
    closeWith: { type: String, enum: ["photo", "answer"], required: true },
    isOn: { type: Boolean, default: true },
  },
  { _id: false },
);

const organizationSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, match: /^[a-z0-9-]{2,40}$/ },
    domains: { type: [{ type: String, lowercase: true, trim: true }], default: [] },
    status: { type: String, enum: ["setup", "active", "suspended"], default: "setup" },
    kinds: { type: [{ type: String, enum: KINDS }], required: true },
    brandColor: { type: String, default: "#2459F2", match: /^#[0-9A-Fa-f]{6}$/ },
    allowedFeatures: { type: [String], default: [] },
    features: { type: [String], default: [] },
    areas: { type: [new Schema({ key: { type: String, required: true }, name: { type: String, required: true } }, { _id: false })], default: [] },
    problems: { type: [problemSchema], default: [] },
    // null: aam water plant (packages/shared, offerOf)
    offer: {
      type: new Schema({ name: { type: String, required: true }, short: { type: String, required: true }, choices: { type: [String], default: [] } }, { _id: false }),
      default: null,
    },
  },
  { timestamps: true },
);
organizationSchema.index({ domains: 1 }, { unique: true, partialFilterExpression: { "domains.0": { $exists: true } } });

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    fullName: { type: String, required: true },
    isPlatformOwner: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const ROLES = ["org_owner", "manager", "technician"] as const;
export type Role = (typeof ROLES)[number];

const membershipSchema = new Schema(
  {
    orgId,
    userId: { type: ObjectId, ref: "User", required: true },
    role: { type: String, enum: ROLES, required: true },
    areaKeys: { type: [String], default: [] },
    status: { type: String, enum: ["pending", "active", "declined", "disabled"], default: "pending" },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
);
membershipSchema.plugin(tenantPlugin);
membershipSchema.index({ orgId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1 });

const sessionSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    membershipId: { type: ObjectId, ref: "Membership", default: null }, // null: platform owner
    refreshHash: { type: String, required: true, unique: true },
    previousHash: { type: String, default: null, index: true },
    rotatedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

// ---------- Cheezein aur reports ----------

const assetSchema = new Schema(
  {
    orgId,
    kind,
    code: { type: String, required: true, uppercase: true, match: /^[A-Z0-9-]{1,32}$/ },
    name: { type: String, required: true },
    areaKey: { type: String, required: true },
    location: {
      type: new Schema({ type: { type: String, enum: ["Point"], required: true }, coordinates: { type: [Number], required: true } }, { _id: false }),
      default: undefined, // truck ki jagah pakki nahi
    },
    routeLabel: { type: String, default: null },
    driverLabel: { type: String, default: null },
    isSample: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
assetSchema.plugin(tenantPlugin);
assetSchema.index({ orgId: 1, code: 1 }, { unique: true });
assetSchema.index({ orgId: 1, location: "2dsphere" });

const reportSchema = new Schema(
  {
    orgId,
    assetId: { type: ObjectId, ref: "Asset", required: true },
    kind,
    areaKey: { type: String, required: true },
    // Us waqt ki copy: settings badalne se purani report ka waada na badle
    problemKey: { type: String, required: true },
    problemTitle: { type: String, required: true },
    targetHours: { type: Number, required: true },
    closeWith: { type: String, enum: ["photo", "answer"], required: true },
    isUnsafe: { type: Boolean, default: false },

    photoId: { type: ObjectId, ref: "Photo", default: null },
    status: { type: String, enum: ["new", "assigned", "resolved"], required: true },
    isOpen: { type: Boolean, required: true },
    assigneeId: { type: ObjectId, ref: "Membership", default: null },
    assignedAt: { type: Date, default: null },
    dueAt: { type: Date, required: true },
    resolvedAt: { type: Date, default: null },
    resolvePhotoId: { type: ObjectId, ref: "Photo", default: null },
    answerText: { type: String, default: null },
    // Khud kisi technician ko na jaye: driver ki shikayat, dobara khuli, ya technician ne wapas kar di
    needsManager: { type: Boolean, default: false },
    help: {
      type: new Schema(
        {
          reason: { type: String, enum: HELP_REASONS, required: true },
          note: { type: String, default: "" },
          at: { type: Date, required: true },
          byId: { type: ObjectId, ref: "Membership", required: true },
          partSentAt: { type: Date, default: null },
        },
        { _id: false },
      ),
      default: null,
    },
    reminded: { type: [String], default: [] }, // "soon", "late": har yaad dihani aik dafa

    affectedCount: { type: Number, default: 1 },
    worksCount: { type: Number, default: 0 },
    reopenCount: { type: Number, default: 0 },
    trackingToken: { type: String, required: true, unique: true },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);
reportSchema.plugin(tenantPlugin);
// Aik cheez par aik masle ki aik hi khuli report. Do log aik sath bhejein to bhi.
reportSchema.index({ orgId: 1, assetId: 1, problemKey: 1 }, { unique: true, partialFilterExpression: { isOpen: true } });
reportSchema.index({ orgId: 1, isOpen: 1, dueAt: 1 });
reportSchema.index({ orgId: 1, assigneeId: 1, isOpen: 1, dueAt: 1 });
reportSchema.index({ orgId: 1, assetId: 1, resolvedAt: -1 });

// Har phone ki aik row. Is se ginti hoti hai, aur har bande ka apna note mehfooz rehta hai.
const followerSchema = new Schema(
  {
    orgId,
    reportId: { type: ObjectId, ref: "Report", required: true },
    deviceId: { type: String, required: true },
    isAffected: { type: Boolean, default: false },
    works: { type: Boolean, default: false },
    note: { type: String, default: null },
    where: { type: String, default: null }, // truck: "kahan intezar tha"
  },
  { timestamps: true },
);
followerSchema.plugin(tenantPlugin);
followerSchema.index({ reportId: 1, deviceId: 1 }, { unique: true });

const eventSchema = new Schema(
  {
    orgId,
    reportId: { type: ObjectId, ref: "Report", required: true },
    type: { type: String, enum: ["created", "assigned", "resolved", "reopened", "help", "part_sent"], required: true },
    actorId: { type: ObjectId, ref: "Membership", default: null }, // null: aam banda ya system
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
eventSchema.plugin(tenantPlugin);
eventSchema.index({ orgId: 1, reportId: 1, createdAt: 1 });

const photoSchema = new Schema(
  {
    orgId,
    storageKey: { type: String, required: true },
    purpose: { type: String, enum: ["report", "resolve"], required: true },
    state: { type: String, enum: ["temp", "attached"], default: "temp" },
    uploadedBy: { type: ObjectId, ref: "Membership", default: null },
    analyzed: { type: Boolean, default: false },
  },
  { timestamps: true },
);
photoSchema.plugin(tenantPlugin);
photoSchema.index({ state: 1, createdAt: 1 });

// ---------- Login ke raaste ----------

const inviteSchema = new Schema(
  {
    orgId,
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ROLES, required: true },
    areaKeys: { type: [String], default: [] },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);
inviteSchema.plugin(tenantPlugin);
inviteSchema.index({ orgId: 1, email: 1 }, { unique: true });

const emailCodeSchema = new Schema(
  {
    purpose: { type: String, enum: ["signup", "reset"], required: true },
    email: { type: String, required: true, lowercase: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    data: { type: Schema.Types.Mixed, default: {} },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

const pushDeviceSchema = new Schema(
  { userId: { type: ObjectId, ref: "User", required: true, index: true }, token: { type: String, required: true, unique: true } },
  { timestamps: true },
);

// ---------- Naye plant ya tanker ki darkhwast ----------

const requestGroupSchema = new Schema(
  {
    orgId,
    kind,
    areaKey: { type: String, required: true },
    status: { type: String, enum: ["received", "visit", "approved", "running", "declined"], default: "received" },
    isOpen: { type: Boolean, default: true },
    count: { type: Number, default: 0 },
    reason: { type: String, default: null },
    assetId: { type: ObjectId, ref: "Asset", default: null },
    closedAt: { type: Date, default: null },
    steps: { type: [new Schema({ status: { type: String, required: true }, at: { type: Date, required: true } }, { _id: false })], default: [] },
  },
  { timestamps: true },
);
requestGroupSchema.plugin(tenantPlugin);
// Aik ilaqe ki khuli darkhwastein aik hi jagah jama hon
requestGroupSchema.index({ orgId: 1, kind: 1, areaKey: 1 }, { unique: true, partialFilterExpression: { isOpen: true } });

const requestSchema = new Schema(
  {
    orgId,
    groupId: { type: ObjectId, ref: "RequestGroup", required: true },
    deviceId: { type: String, required: true },
    trackingToken: { type: String, required: true, unique: true },
    landmark: { type: String, required: true },
    need: { type: String, default: "" }, // organization ki offer.choices mein se
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    people: { type: String, enum: PEOPLE_RANGES, required: true },
    source: { type: String, default: "" },
    phone: { type: String, default: null }, // sirf manager dekhta hai
  },
  { timestamps: true },
);
requestSchema.plugin(tenantPlugin);
requestSchema.index({ groupId: 1, deviceId: 1 }, { unique: true });

// Settings, role aur features kis ne badle
const auditSchema = new Schema(
  { orgId, userId: { type: ObjectId, ref: "User", required: true }, action: { type: String, required: true }, data: { type: Schema.Types.Mixed, default: {} } },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.plugin(tenantPlugin);
auditSchema.index({ orgId: 1, createdAt: -1 });

export const Organization = model("Organization", organizationSchema);
export const User = model("User", userSchema);
export const Membership = model("Membership", membershipSchema);
export const Session = model("Session", sessionSchema);
export const Asset = model("Asset", assetSchema);
export const Report = model("Report", reportSchema);
export const ReportFollower = model("ReportFollower", followerSchema);
export const ReportEvent = model("ReportEvent", eventSchema);
export const Photo = model("Photo", photoSchema);
export const Invite = model("Invite", inviteSchema);
export const EmailCode = model("EmailCode", emailCodeSchema);
export const PushDevice = model("PushDevice", pushDeviceSchema);
export const RequestGroup = model("RequestGroup", requestGroupSchema);
export const WaterRequest = model("WaterRequest", requestSchema);
export const AuditLog = model("AuditLog", auditSchema);

export const ALL_MODELS = [Organization, User, Membership, Session, Asset, Report, ReportFollower, ReportEvent, Photo, Invite, EmailCode, PushDevice, RequestGroup, WaterRequest, AuditLog];

export type OrgDoc = HydratedDocument<InferSchemaType<typeof organizationSchema>>;
export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export type MembershipDoc = HydratedDocument<InferSchemaType<typeof membershipSchema>>;
export type AssetDoc = HydratedDocument<InferSchemaType<typeof assetSchema>>;
export type ReportDoc = HydratedDocument<InferSchemaType<typeof reportSchema>>;
export type PhotoDoc = HydratedDocument<InferSchemaType<typeof photoSchema>>;
export type RequestGroupDoc = HydratedDocument<InferSchemaType<typeof requestGroupSchema>>;
