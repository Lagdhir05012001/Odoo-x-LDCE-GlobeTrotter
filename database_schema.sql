-- ============================================================
-- GlobeTrotter Database Schema
-- ============================================================

-- 1. Create Users Table
CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    profile_picture_url VARCHAR(255),
    language_pref VARCHAR(50) DEFAULT 'English',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create Trips Table
CREATE TABLE IF NOT EXISTS Trips (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    cover_photo_url VARCHAR(255),
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- 3. Create Cities Table
CREATE TABLE IF NOT EXISTS Cities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(255) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    cost_index DECIMAL(5,2),
    popularity_score INT,
    best_season VARCHAR(100),
    timezone VARCHAR(100),
    currency VARCHAR(50),
    UNIQUE KEY unique_city_country (name, country)
);

-- 4. Create Trip Stops (Itinerary Builder)
CREATE TABLE IF NOT EXISTS TripStops (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trip_id INT NOT NULL,
    city_id INT NOT NULL,
    arrival_date DATE,
    departure_date DATE,
    stop_order INT NOT NULL,
    notes TEXT,
    FOREIGN KEY (trip_id) REFERENCES Trips(id) ON DELETE CASCADE,
    FOREIGN KEY (city_id) REFERENCES Cities(id) ON DELETE RESTRICT
);

-- 5. Create Activities Table (Global catalog)
CREATE TABLE IF NOT EXISTS Activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    city_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    activity_type VARCHAR(100),
    estimated_cost DECIMAL(10, 2),
    duration_minutes INT,
    image_url VARCHAR(255),
    rating DECIMAL(3,2),
    FOREIGN KEY (city_id) REFERENCES Cities(id) ON DELETE CASCADE
);

-- 6. Create Itinerary Activities (Activities added to a specific stop)
CREATE TABLE IF NOT EXISTS ItineraryActivities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trip_stop_id INT NOT NULL,
    activity_id INT NOT NULL,
    scheduled_time DATETIME,
    actual_cost DECIMAL(10, 2),
    notes TEXT,
    FOREIGN KEY (trip_stop_id) REFERENCES TripStops(id) ON DELETE CASCADE,
    FOREIGN KEY (activity_id) REFERENCES Activities(id) ON DELETE CASCADE
);

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_trips_user ON Trips(user_id);
CREATE INDEX IF NOT EXISTS idx_tripstops_trip ON TripStops(trip_id);
CREATE INDEX IF NOT EXISTS idx_activities_city ON Activities(city_id);
CREATE INDEX IF NOT EXISTS idx_itinerary_stop ON ItineraryActivities(trip_stop_id);

-- ============================================================
-- Seed Data: Cities
-- ============================================================
INSERT INTO Cities (name, country, description, cost_index, popularity_score, best_season, timezone, currency) VALUES
('Paris', 'France', 'The City of Light, famous for the Eiffel Tower, world-class cuisine and art.', 150.00, 100, 'Spring (Apr-Jun)', 'Europe/Paris', 'EUR'),
('Tokyo', 'Japan', 'A blend of ultramodern and traditional, with neon-lit skyscrapers and historic temples.', 140.00, 95, 'Spring (Mar-May)', 'Asia/Tokyo', 'JPY'),
('New York', 'USA', 'The city that never sleeps — iconic skyline, Broadway, and Central Park.', 180.00, 98, 'Fall (Sep-Nov)', 'America/New_York', 'USD'),
('Bali', 'Indonesia', 'Tropical paradise with stunning rice terraces, temples, and surf beaches.', 60.00, 85, 'Dry Season (May-Sep)', 'Asia/Makassar', 'IDR'),
('Rome', 'Italy', 'The Eternal City, home to the Colosseum, Vatican, and centuries of history.', 130.00, 90, 'Spring (Apr-Jun)', 'Europe/Rome', 'EUR'),
('Barcelona', 'Spain', 'A vibrant city with stunning Gaudi architecture, beaches and rich culture.', 120.00, 88, 'Summer (Jun-Aug)', 'Europe/Madrid', 'EUR'),
('Dubai', 'UAE', 'A futuristic city in the desert with record-breaking skyscrapers and luxury shopping.', 160.00, 92, 'Winter (Nov-Mar)', 'Asia/Dubai', 'AED'),
('Bangkok', 'Thailand', 'A dazzling metropolis of ornate temples, street food and rooftop bars.', 55.00, 87, 'Cool Season (Nov-Feb)', 'Asia/Bangkok', 'THB'),
('London', 'UK', 'A world city with royal history, iconic landmarks and eclectic neighborhoods.', 170.00, 96, 'Summer (Jun-Aug)', 'Europe/London', 'GBP'),
('Kyoto', 'Japan', 'Japan''s cultural heart with over 1000 temples, geisha districts and bamboo groves.', 120.00, 89, 'Spring (Mar-May)', 'Asia/Tokyo', 'JPY')
ON DUPLICATE KEY UPDATE
    description = VALUES(description),
    cost_index = VALUES(cost_index),
    popularity_score = VALUES(popularity_score),
    best_season = VALUES(best_season),
    timezone = VALUES(timezone),
    currency = VALUES(currency);

-- ============================================================
-- Seed Data: Activities (per city)
-- City IDs: 1=Paris, 2=Tokyo, 3=New York, 4=Bali, 5=Rome,
--           6=Barcelona, 7=Dubai, 8=Bangkok, 9=London, 10=Kyoto
-- ============================================================

-- Paris (city_id = 1)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(1, 'Eiffel Tower Visit', 'Ascend the iconic iron lattice tower for panoramic city views.', 'Sightseeing', 30.00, 180, 4.80),
(1, 'Louvre Museum', 'Explore the world''s largest art museum, home to the Mona Lisa.', 'Culture', 20.00, 240, 4.70),
(1, 'Seine River Cruise', 'Scenic boat cruise passing Notre Dame, Musée d''Orsay and more.', 'Cruise', 15.00, 60, 4.50),
(1, 'Montmartre Food Walk', 'Taste croissants, macarons and cheese in the artsy Montmartre district.', 'Food', 40.00, 120, 4.60);

-- Tokyo (city_id = 2)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(2, 'Shibuya Crossing Walk', 'Experience the world''s busiest pedestrian crossing in Shibuya.', 'Sightseeing', 0.00, 30, 4.60),
(2, 'Senso-ji Temple', 'Visit Tokyo''s oldest temple in the historic Asakusa district.', 'Culture', 0.00, 90, 4.70),
(2, 'Tsukiji Market Food Tour', 'Sample fresh sushi, sashimi and street food at the famous Tsukiji Outer Market.', 'Food', 50.00, 120, 4.80),
(2, 'teamLab Borderless', 'Immersive digital art museum with interactive light installations.', 'Art', 32.00, 180, 4.90);

-- New York (city_id = 3)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(3, 'Statue of Liberty Ferry', 'Ferry ride to Liberty Island with views of the iconic statue.', 'Sightseeing', 24.00, 240, 4.70),
(3, 'Central Park Walk', 'Stroll through 843 acres of greenery in the heart of Manhattan.', 'Nature', 0.00, 120, 4.80),
(3, 'Broadway Show', 'Watch a world-class musical on the legendary Broadway strip.', 'Entertainment', 120.00, 180, 4.90),
(3, 'NYC Food Tour', 'Taste iconic New York pizza, hot dogs and bagels across Manhattan.', 'Food', 60.00, 150, 4.60);

-- Bali (city_id = 4)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(4, 'Tanah Lot Temple', 'Visit the iconic sea temple perched on a rocky outcrop.', 'Culture', 5.00, 120, 4.70),
(4, 'Ubud Rice Terrace Trek', 'Trek through breathtaking tiered rice paddies in Ubud.', 'Adventure', 10.00, 180, 4.80),
(4, 'Kuta Beach Surfing', 'Take a beginner surf lesson on Bali''s famous Kuta Beach.', 'Adventure', 25.00, 120, 4.60),
(4, 'Balinese Cooking Class', 'Learn to cook traditional Balinese dishes with a local chef.', 'Food', 35.00, 240, 4.90);

-- Rome (city_id = 5)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(5, 'Colosseum Tour', 'Guided tour of the ancient Roman amphitheatre and Forum.', 'Culture', 18.00, 180, 4.80),
(5, 'Vatican Museums', 'Explore Vatican Museums and the magnificent Sistine Chapel.', 'Culture', 22.00, 240, 4.80),
(5, 'Trevi Fountain Visit', 'Toss a coin in the stunning Baroque Trevi Fountain.', 'Sightseeing', 0.00, 30, 4.50),
(5, 'Roman Pizza & Gelato Tour', 'Sample authentic Roman pizza al taglio and artisan gelato.', 'Food', 30.00, 120, 4.70);

-- Barcelona (city_id = 6)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(6, 'Sagrada Familia', 'Visit Gaudi''s unfinished masterpiece basilica.', 'Culture', 26.00, 120, 4.90),
(6, 'Las Ramblas Walk', 'Stroll down Barcelona''s famous tree-lined pedestrian boulevard.', 'Sightseeing', 0.00, 60, 4.40),
(6, 'Tapas & Wine Tour', 'Taste authentic Catalan tapas and wines in the Gothic Quarter.', 'Food', 45.00, 150, 4.70);

-- Dubai (city_id = 7)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(7, 'Burj Khalifa Observation', 'Visit the observation deck of the world''s tallest building.', 'Sightseeing', 35.00, 90, 4.70),
(7, 'Desert Safari', 'Thrilling dune bashing, camel riding and stargazing in the desert.', 'Adventure', 80.00, 360, 4.80),
(7, 'Dubai Mall & Fountain', 'Shop at the world''s largest mall and watch the Dubai Fountain show.', 'Entertainment', 0.00, 180, 4.50);

-- Bangkok (city_id = 8)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(8, 'Grand Palace Tour', 'Explore the ornate Grand Palace and the sacred Wat Phra Kaew temple.', 'Culture', 16.00, 180, 4.70),
(8, 'Chatuchak Weekend Market', 'Explore one of the world''s largest markets with thousands of stalls.', 'Shopping', 0.00, 240, 4.50),
(8, 'Thai Street Food Tour', 'Sample pad thai, mango sticky rice and exotic dishes on a street food walk.', 'Food', 20.00, 120, 4.90);

-- London (city_id = 9)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(9, 'Tower of London', 'Explore the historic castle and see the Crown Jewels.', 'Culture', 34.00, 180, 4.60),
(9, 'British Museum', 'World-class free museum with artefacts spanning human history.', 'Culture', 0.00, 240, 4.80),
(9, 'Thames River Walk', 'Walk along the South Bank from Tower Bridge to Westminster.', 'Sightseeing', 0.00, 90, 4.60);

-- Kyoto (city_id = 10)
INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, rating) VALUES
(10, 'Fushimi Inari Shrine', 'Walk through thousands of vermilion torii gates up the sacred mountain.', 'Culture', 0.00, 180, 4.90),
(10, 'Arashiyama Bamboo Grove', 'Walk through the ethereal bamboo forest in Arashiyama.', 'Nature', 0.00, 90, 4.80),
(10, 'Traditional Tea Ceremony', 'Experience a serene Japanese tea ceremony with a local host.', 'Culture', 40.00, 60, 4.90);
