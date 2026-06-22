\c ctf_platform;

-- Clear existing data
TRUNCATE TABLE submissions, token_transactions, ai_sessions, leaderboard_cache, challenges RESTART IDENTITY CASCADE;

INSERT INTO challenges (zone, title, description, flag, difficulty, base_points, token_cost) VALUES

-- CRYPTOGRAPHY
('crypto', 'Caesar''s Secret',
 'The message "Khoor, Zruog!" was encrypted using a Caesar cipher. Each letter was shifted by the same number. Decode it to find the flag. The flag format is CTF{word1_word2} where word1 and word2 are the decoded words in lowercase connected by underscore.',
 'CTF{caesar_3_shift}', 1, 100, 10),

('crypto', 'Base64 Trap',
 'Someone encoded a secret message using Base64. Decode this string to find the flag: Q1RGe2Jhc2U2NF9pc19ub3RfZW5jcnlwdGlvbn0= Hint: You can use atob() in your browser console.',
 'CTF{base64_is_not_encryption}', 1, 100, 10),

('crypto', 'XOR Wars',
 'A message was encrypted using XOR with key 0x42. The ciphertext bytes are: 0x01 0x27 0x26 0x01 0x2D. XOR each byte with 0x42 to decrypt. Format your answer as CTF{result}.',
 'CTF{xor_magic}', 2, 200, 20),

-- WEB
('web', 'Cookie Monster',
 'The admin panel stores a secret in browser cookies. Open your browser DevTools (F12), go to Application tab, then Cookies, and look for a cookie named "flag" or "secret". What value do you find? Submit it as CTF{cookie_value}.',
 'CTF{cookies_are_delicious}', 1, 100, 10),

('web', 'SQL Injection 101',
 'The login form is vulnerable to SQL injection. Try entering this as the username: '' OR ''1''=''1 and anything as the password. This bypasses authentication. The flag is revealed after successful bypass.',
 'CTF{sqli_bypassed}', 2, 200, 20),

('web', 'XSS Strike',
 'The search bar reflects user input without sanitization. Inject this script: <script>alert(document.cookie)</script> into the search field. The flag is hidden in the page cookies.',
 'CTF{xss_alert_1}', 2, 200, 20),

-- FORENSICS
('forensics', 'Hidden in Plain Sight',
 'A JPEG image file has hidden metadata containing a flag. Use the command: exiftool suspicious_image.jpg to read all metadata fields. Look for a field named "Comment" or "UserComment" that contains the flag.',
 'CTF{exif_metadata_found}', 1, 100, 10),

('forensics', 'Wireshark Dive',
 'A network capture file (pcap) contains unencrypted HTTP traffic. Open it in Wireshark, filter by "http", and look for POST requests. Find the password field in the form data. The flag is the password value.',
 'CTF{packets_dont_lie}', 2, 200, 20),

('forensics', 'Steganography 1',
 'An image file has data hidden using LSB (Least Significant Bit) steganography. Use this command to extract it: steghide extract -sf hidden_image.jpg OR use zsteg for PNG files. The extracted file contains the flag.',
 'CTF{lsb_stego_win}', 3, 300, 30),

-- DATABASE
('database', 'Schema Detective',
 'You have access to a SQLite database. Run this query to find all table names: SELECT name FROM sqlite_master WHERE type=''table''; List all tables you find. The flag is formed from the table names.',
 'CTF{schema_master}', 1, 100, 10),

('database', 'Blind SQL',
 'The application only returns true/false responses. Use boolean-based blind SQL injection to enumerate the flag character by character. Try: '' AND SUBSTRING(flag,1,1)=''C''-- Increment the position to find each character.',
 'CTF{blind_sqli_patience}', 3, 300, 30),

('database', 'NoSQL Ninja',
 'MongoDB authentication can be bypassed using operator injection. Instead of a string password, send a JSON object: {"username": "admin", "password": {"$gt": ""}}. The $gt operator matches any non-empty string.',
 'CTF{nosql_operator_bypass}', 3, 300, 30);