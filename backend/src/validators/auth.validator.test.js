import assert from "node:assert/strict";
import test from "node:test";
import { changePasswordSchema } from "./auth.validator.js";

test("accepts a current password and a valid new password", () => {
  const result = changePasswordSchema.safeParse({
    body: {
      current_password: "current-password",
      new_password: "new-password-123",
    },
  });

  assert.equal(result.success, true);
});

test("rejects a missing current password or a short new password", () => {
  const missingCurrentPassword = changePasswordSchema.safeParse({
    body: {
      current_password: "",
      new_password: "new-password-123",
    },
  });
  const shortNewPassword = changePasswordSchema.safeParse({
    body: {
      current_password: "current-password",
      new_password: "short",
    },
  });

  assert.equal(missingCurrentPassword.success, false);
  assert.equal(shortNewPassword.success, false);
});
