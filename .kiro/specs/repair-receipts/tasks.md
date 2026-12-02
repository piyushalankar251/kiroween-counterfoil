# Kiro implementation brief

These tasks are prepared for a signed-in Kiro session. Check a box only after reviewing the implementation and its test output.

- [ ] In Kiro IDE, use a Feature Spec to improve the earlier-copy comparison. When the shop holds issue 2 at ₹600 and the customer presents issue 1 at ₹450, show the ₹150 increase, both issue numbers and the shop’s recorded reason together. Define the equal-price, decrease and unrelated-ticket cases before implementing.
- [ ] Ask Kiro to derive and run a property test. For every valid pair of successive prices in paise, the displayed signed difference must equal the newer estimate minus the earlier estimate. Unrelated or divergent histories must never be presented as an agreed price change.
- [ ] Have Kiro implement the comparison and test the complete journey. Keep the browser test’s original receipt fixture and add an assertion for the new result. Check the narrow-screen reading order and keyboard operation.
- [ ] Use a Kiro task-completion hook to run the repository checks. Capture one actual run, its result, and any change it prompted. Preserve the reviewed spec and commit in the repo.
- [ ] Record the phone and shop views side by side. Show the original, changed estimate, customer decision and pickup. Show the Kiro requirement, the corresponding test and its real result. Publish only evidence from completed work.

Suggested opening prompt in Kiro:

> Open the existing repair-receipts requirements and design. Implement the earlier-copy comparison task. Start with the ₹450 to ₹600 example, derive the correctness properties, show the test failing before the change, then implement and run the browser workflow. Preserve the v1 receipt format and offline files.

[Kiro feature specs](https://kiro.dev/docs/specs/) · [Correctness properties in Kiro IDE](https://kiro.dev/docs/specs/correctness/)
