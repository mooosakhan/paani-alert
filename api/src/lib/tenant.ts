import { Types, type Schema } from "mongoose";

// MongoDB mein RLS nahi. Yeh plugin us ki jagah hai: jis query mein orgId na ho, woh chalti hi nahi.
// Nikalne ka wahid rasta .setOptions({ skipTenant: true }) hai. Yeh sirf wahan istemal karo jahan
// pehchan khud raaz ho (tracking token, session) ya platform sirf ginti dekh raha ho.
const QUERY_OPS = [
  "find", "findOne", "findOneAndUpdate", "findOneAndDelete", "findOneAndReplace",
  "countDocuments", "distinct", "updateOne", "updateMany", "deleteOne", "deleteMany", "replaceOne",
] as const;

// Sirf asli id chalegi. undefined, null ya { $ne: null } jaisi cheez nahi.
const isOrgId = (value: unknown) => value instanceof Types.ObjectId || (typeof value === "string" && Types.ObjectId.isValid(value));

export class TenantError extends Error {}

export function tenantPlugin(schema: Schema) {
  if (!schema.path("orgId")) throw new TenantError("tenantPlugin needs an orgId field");

  schema.pre([...QUERY_OPS] as never, { query: true, document: false } as never, function (this: any) {
    if (this.getOptions().skipTenant) return;
    if (!isOrgId(this.getFilter().orgId)) throw new TenantError(`${this.model.modelName}.${this.op} without orgId`);
  });

  schema.pre("aggregate", function (this: any) {
    if (this.options.skipTenant) return;
    const first = this.pipeline()[0];
    if (!(first?.$match?.orgId instanceof Types.ObjectId)) {
      throw new TenantError(`${this.model().modelName}.aggregate without orgId`);
    }
  });

  schema.pre(["estimatedDocumentCount"] as never, function () {
    throw new TenantError("estimatedDocumentCount counts every organization");
  });
}
