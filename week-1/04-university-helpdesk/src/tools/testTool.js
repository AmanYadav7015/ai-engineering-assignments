// Step 2 & 4: test the lookup and the tool directly, without any AI.
// Run: npm run test:tool   (no API key needed)
import { getUniversityInformation, universityInfoTool } from "./universityInfoTool.js";

console.log("Lookup 'Library ':", getUniversityInformation("  Library "));
console.log("Lookup 'exams':", getUniversityInformation("exams"));
console.log("Lookup 'hostel wifi':", getUniversityInformation("hostel wifi"));

console.log("Tool valid:", await universityInfoTool.invoke({ topic: "fees" }));
console.log("Tool unknown:", await universityInfoTool.invoke({ topic: "parking" }));

try {
  await universityInfoTool.invoke({ topic: 42 });
} catch (error) {
  console.log("Tool invalid input rejected by Zod:", error.message.split("\n")[0]);
}
