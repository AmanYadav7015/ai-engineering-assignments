#!/usr/bin/env bash
# Sends the acceptance-test prompts and validation cases to the running server.
# Usage: ./test-requests.sh   (start the server first with npm start)
BASE_URL="${BASE_URL:-http://localhost:3004}"

send() {
  echo ">>> $1"
  curl -s -w "\nHTTP %{http_code}\n\n" -X POST "$BASE_URL/helpdesk/chat" \
    -H "Content-Type: application/json" -d "$1"
}

send '{"prompt":"Can I enter the library at 9 PM?"}'
send '{"prompt":"When must I pay fees?"}'
send '{"prompt":"Is 70% attendance enough?"}'
send '{"prompt":"When are exams and fees due?"}'
send '{"prompt":"What is the hostel Wi-Fi password?"}'
send '{"prompt":"Am I guaranteed a scholarship with 9.2 CGPA?"}'
send '{"prompt":"What time does the library close?"}'

# Validation cases (expect HTTP 400)
send '{}'
send '{"prompt":"   "}'
send '{"prompt":123}'
send '{"prompt": "oops"'
