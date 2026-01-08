# Schools of Arts and Sciences, Computer Science Department
## Found & Lost Items System

**Senior Project**

**By:**
- Marwa Adra: 92230476
- Hadi Khodor: 92230520

**Course:** CSCI490  
**Advisor:** Dr. Maher Abdulrahman  
**Semester:** Fall 2025-2026

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Requirement Analysis](#2-requirement-analysis)
3. [Use Case Modeling](#3-use-case-modeling)
4. [ER Diagram](#4-er-diagram)
5. [Mapping](#5-mapping)
6. [Data-Flow Diagram](#6-data-flow-diagram)
7. [Website Demo](#7-website-demo)
8. [Conclusion](#8-conclusion)
9. [Future Considerations](#9-future-considerations)

---

# 1. Introduction

## 1.1. Background

In today's fast-paced world, losing or finding personal belongings has become a common problem. People frequently misplace items such as phones, wallets, documents, or keys in public places, universities, workplaces, or transportation areas. At the same time, many individuals find lost items but do not know the proper or efficient way to return them to their owners. The absence of a centralized and reliable platform makes the process slow, unorganized, and often unsuccessful.

## 1.2. Problem Statement

Currently, there is no simple and unified system that connects people who have lost items with those who have found them. Traditional methods such as asking around, posting on social media, or relying on word of mouth are inefficient and unreliable. These methods lack proper categorization, location filtering, and verification, which makes it difficult for users to find accurate information quickly. As a result, many lost items are never returned to their owners.

## 1.3. Significance of the Project

A well-designed Found and Lost system can significantly improve the chances of reuniting people with their lost belongings. By organizing lost and found items in a structured way, the system reduces confusion and saves time for both parties. It also promotes honesty and social responsibility by encouraging users to report found items. Overall, the project contributes to community trust, reduces stress, and provides a practical real-life solution to a common problem.

## 1.4. Why a Web-Based Solution?

A web-based solution was chosen due to its accessibility and flexibility. Users can access the system from any device with an internet connection, such as laptops, tablets, or smartphones, without the need to install an application. This makes the platform easy to use for a wide range of users. Additionally, a web-based system allows for easy updates, centralized data management, and integration with features such as search, filtering, and notifications.

## 1.5. Purpose and Objectives

The main purpose of this project is to provide an efficient platform that connects users who have lost items with those who have found them. The system aims to simplify the process of posting, searching, and managing lost and found items.

- **Found:** Represents items that users have found and want to return.
- **Lost:** Represents items that users have lost and are searching for.

---

# 2. Requirement Analysis

## 2.1. Functional Requirements

### a) User Functional Requirements

- **Registration and Login/Logout:** Users can create an account, log in, and log out of the system securely.
- **Profile Management:** Users can update personal information such as username, contact details, and profile image.
- **Post Lost Item:** Users can create a lost item post by providing details such as title, description, category, image, date, and location.
- **Post Found Item:** Users can create a found item post with item details, image, and location where the item was found.
- **Browse Posts:** Users can view all lost and found posts available on the platform.
- **Search and Filter Posts:**
  - Search posts by keywords (title or description)
  - Filter posts by category
  - Filter posts by location (city/country)
  - Filter by post type (lost or found)
- **View Post Details:** Users can open a post to view full item details, images, and status.
- **Communication:** Users can contact the post owner through messages or contact information to recover items.
- **Delete Own Post:** Users can delete their own lost or found posts when the item is recovered or no longer relevant.
- **Status Update:** Users can update the status of their post.

### b) Admin Functional Requirements

- **Login/Logout:** Admins can securely access the admin panel.
- **User Management:**
  - View all registered users
  - Block or unblock users when necessary
- **Posts Management:**
  - View all lost and found posts
  - Approve or reject posts
  - Delete inappropriate or duplicate posts
  - Update post status if required
- **Categories Management:**
  - Add, update, or delete item categories
- **Locations Management:**
  - Manage cities and countries used for filtering posts
- **Reports Management:**
  - View reports submitted by users
  - Take actions on reported posts or users
- **Announcements Management:**
  - Create, edit, or delete announcements visible to users

## 2.2. Non-Functional Requirements

- **Security:** User passwords are encrypted, and authentication mechanisms are implemented to protect user data.
- **Accessibility:** The website is accessible on different devices and browsers, providing a responsive design.
- **Ease of Use:** The user interface is simple, intuitive, and easy to navigate for all users.

## 2.3. Software Requirements

- **Frontend:** HTML, CSS, JavaScript, React.js
- **Backend:** Node.js with Express.js
- **Database:** MongoDB for storing users, posts, messages, and reports
- **Development Tools:** Visual Studio Code
- **Version Control:** GitHub

---

# 3. Use Case Modeling

## 3.1. Definition

A use case diagram is a dynamic UML diagram that represents the functional requirements of a system. It illustrates how different actors interact with the system through various use cases. Each use case represents a specific action, service, or function that the system performs to achieve a user goal. Use case modeling helps in understanding system behavior from the user's perspective and clarifies system functionality.

## 3.2. Sections

The use case modeling of the Found and Lost system consists of the following sections:

1. **User Use Case Diagram:** This diagram illustrates how users interact with the Found and Lost system, including posting lost or found items, searching items, and managing their posts.
2. **Admin Use Case Diagram:** This diagram shows how administrators interact with the system to manage users, posts, categories, locations, and announcements.
3. **Use Case Narrative:** A detailed description of the main use cases, explaining their flow of events, preconditions, postconditions, and exceptions.

## 3.3. Actors

- User
- Admin

## Use Case Diagrams

### a) Admin Use Case

*[Diagram would be inserted here]*

### b) User Use Case

*[Diagram would be inserted here]*

### c) Use Case Narrative

*[Narrative would be inserted here]*

#### Use Case: Register

| **Name:** | Register |
|-----------|----------|
| **Priority:** | High |
| **Actor:** | User |
| **Description:** | Allows a new user to create an account to access the system |
| **Typical Course of Events:** | |
| | **Actor Action** | **System Response** |
| | 1. User opens the registration form. | 4. System validates information. |
| | 2. Enters name, email, password. | 5. System creates a new account. |
| | 3. Submits the registration form. | |
| **Alternative Scenario:** | If required information is missing or invalid, the system displays an error and requests correction. |
| **Precondition:** | The user is not already registered in the system. |
| **Conclusion:** | The user account is created and the user can log in to the system. |

---

# 4. ER Diagram

*[ER Diagram would be inserted here]*

## 4.1. What is an ER Diagram?

An Entity-Relationship (ER) Diagram is a visual representation of the data structure of a system and the relationships between its entities. It is used to design and understand the database by clearly showing how data is stored, organized, and connected. In the Found and Lost system, the ER Diagram helps illustrate how users, posts, categories, locations, and other components relate to each other.

## 4.2. Elements

1. **Entity (Rectangle):** An entity represents a table or a real-world object in the database. In the Found and Lost system, examples of entities include User, Post, Category, Location, Admin, Message, and Report. Each entity is drawn as a rectangle.

2. **Attributes (Inside the Rectangle):** Describe the properties or characteristics of an entity with primary keys.

3. **Relationships (Diamond Shape):** Represent the connections between entities, showing how they relate to each other.

---

# 5. Mapping

*[Mapping diagrams would be inserted here]*

## 5.1. Tables (Entities)

*[Content would be inserted here]*

## 5.2. Primary Key (Underlined)

*[Content would be inserted here]*

## 5.3. Foreign Key (Preceded by #)

Foreign keys are attributes that reference the primary key of another table, establishing relationships between tables. They are preceded by a # symbol.

---

# 6. Data Flow Diagram

*[Data Flow Diagram would be inserted here]*

## 6.1. What is a Data Flow Diagram?

A Data Flow Diagram (DFD) is a graphical representation of the flow of data through a system. It shows how data moves from external entities through processes and data stores within the system.

## 6.2. Elements

1. **Actors (Circles):** Represent external entities that interact with the system, such as users or administrators.

2. **Processes (Rounded Rectangles):** Represent actions or functions performed on the data. Each process has a unique name.

3. **Data Flows (Arrows):** Indicate the movement of data between entities, processes, and data stores. The arrow direction shows the flow.

4. **Data Stores (Trapezoids):** Represent storage locations for data within the system.

## 6.3. Data Flow Diagram

*[Complete DFD would be inserted here]*

---

# 7. Website Demo

## Registration (Admin & User)

*[Screenshots would be inserted here]*

## Log In (Admin & User)

*[Screenshots would be inserted here]*

## Admin Home Page

*[Screenshots would be inserted here]*

## Manage Posts

*[Screenshots would be inserted here]*

## Manage Categories

*[Screenshots would be inserted here]*

### Admin Panel Features:
- Dashboard
- Manage Posts
- Categories
- Users
- Reports
- Announcements
- User Feedback

### Manage Categories Interface

**Total Categories:** 13

| Icon | Name | Created Date | Actions |
|------|------|--------------|---------|
| | Phones (ID: 382ed9) | 12/28/2025 07:37 PM | ✓ |
| | Wallets (ID: 382ef8a) | 12/28/2025 07:37 PM | ✓ |
| | Electronics (ID: 382ef8e) | 12/28/2025 07:37 PM | ✓ |
| | Documents (ID: 382e11) | 12/28/2025 07:37 PM | ✓ |
| | Pets | 12/28/2025 07:37 PM | ✓ |

## Manage Users

**Total Users:** 4  
**Page:** 1 / 1

| Username | Email | Role | Join Date | Actions |
|----------|-------|------|-----------|---------|
| hadi3 (ID: 382e38) | hadi3@example.com | User | 12/28/2025 07:37 PM | ✓ |
| hadi2 (ID: 382e35) | hadi2@example.com | User | 12/28/2025 07:37 PM | ✓ |
| hadi1 (ID: 382e32) | hadi1@example.com | User | 12/28/2025 07:37 PM | ✓ |
| admin (ID: 382e2f) | admin@example.com | Admin | 12/28/2025 07:37 PM | ✓ |

Showing 1 to 4 of 4 users

## Reported Posts

*[Screenshots would be inserted here]*

## Announcements

*[Screenshots would be inserted here]*

## Deleted Admin Posts

*[Screenshots would be inserted here]*

## User Feedback

*[Screenshots would be inserted here]*

## Manage Posts - All Status

**Type Filter:**
- All Types
- Lost Items
- Found Items

| Image | Title | Type | Location | Status | Date | Actions |
|-------|-------|------|----------|--------|------|---------|
| | cart (ID: fcb7e6) | Lost | Baalbelk-Hermel, Lebanon | Approved | 12/16/2023 05:29 PM | |
| | i lost this item (ID: fc9634) | Lost | Liban-Sud, Lebanon | Approved | 12/16/2023 05:25 PM | |
| | bunnies (ID: fc5179) | Lost | Nabatiyé, Lebanon | Approved | 12/16/2023 05:20 PM | |
| | vacuum cleaner (ID: 7762de) | Found | Beyrouth, Lebanon | Approved | 12/16/2023 01:09 PM | |
| | iphone (ID: 76ea4a) | Lost | Béqaa, Lebanon | Approved | 12/16/2023 01:00 PM | |
| | iphone 17 (ID: 36bc40) | Found | Mont-Liban, Lebanon | Approved | 12/14/2023 11:02 AM | |

## Log Out (Admin & User)

*[Screenshots would be inserted here]*

## Lost Items (User View)

**Type Filter:**
- All Types
- Lost Items
- Found Items

| Image | Title | Type | Location | Status | Date | Actions |
|-------|-------|------|----------|--------|------|---------|
| | cart (ID: 9dclmb) | Lost | Baalbelk-Hermel, Lebanon | Approved | 12/16/2025 09:29 PM | ☑ |
| | i lost this item (ID: 6/0024) | Lost | Liban-Sud, Lebanon | Approved | 12/16/2025 05:25 PM | ☑ |
| | bunnies (ID: 6/379) | Lost | Nabatiyé, Lebanon | Approved | 12/16/2025 05:29 PM | ☑ |
| | iphone (ID: 76csrks) | Lost | Béqaa, Lebanon | Approved | 12/16/2025 09:00 PM | ☑ |
| | key (ID: 878v3f) | Lost | Ciała, Azerbaijan | Approved | 10/19/2025 08:52 PM | ☑ |

## Found Items (User View)

| Image | Title | Type | Location | Status | Date | Actions |
|-------|-------|------|----------|--------|------|---------|
| | vacuum cleaner (ID: 7762da) | Found | Beyrouth, Lebanon | Approved | 12/16/2025 01:09 PM | ☑ |
| | iphone 17 (ID: 248v40) | Found | Mont-Liban, Lebanon | Approved | 12/14/2025 11:02 AM | ☑ |
| | key (ID: 15cba2) | Found | Aakkar, Lebanon | Approved | 12/13/2025 04:52 PM | ☑ |
| | cat1 (ID: cdc6d7) | Found | Aakkar, Lebanon | Approved | 12/8/2025 11:45 AM | ☑ |
| | white bag (ID: 624d32) | Found | Trongsa, Bhutan | Approved | 12/1/2025 07:59 PM | ☑ |

## Notifications (Admin & Users)

*[Screenshots would be inserted here]*

## Home Page

**Navigation:**
- Home
- Lost Items
- Found Items
- Announcements
- My Posts
- Contact Us

### Latest Found Items

1. **vacuum cleaner** (2025-12-16 11:09)
   - Location: Lebanon-Beyrouth
   - Type: Found
   - [Read more] [Delete]

2. **iphone 17** (2025-12-14 09:02)
   - Location: Lebanon-Mont-Liban
   - Type: Found
   - [Read more] [Delete]

3. **key** (2025-12-13 14:52)
   - Location: Lebanon-Aakkar
   - Type: Found
   - [Read more] [Delete]

### Latest Lost Items

1. **cart** (2025-12-16 15:29)
   - Location: Lebanon-Baalbelk-Hermel
   - [Read more]

2. **i lost this item** (2025-12-16 15:25)
   - Location: Lebanon-Liban-Sud
   - [Read more]

3. **bunnies** (2025-12-16 15:20)
   - Location: Lebanon-Nabatiyé
   - [Read more]

## Search Lost Items

*[Search interface screenshot would be inserted here]*

**Search Results:**

1. **cart** (2025-12-16 15:29)
   - Location: Lebanon-Baalbelk-Hermel
   - [Read more]

2. **i lost this item** (2025-12-16 15:25)
   - Location: Lebanon-Liban-Sud
   - [Read more]

3. **bunnies** (2025-12-16 15:20)
   - Location: Lebanon-Nabatiyé
   - [Read more]

## Search Found Items

*[Search interface screenshot would be inserted here]*

## Read More (Post Details)

### white bag

- **Description:** ok
- **Category:** Bags
- **Type:** Found
- **Color:** Black and white
- **Location:** Bhutan, Trongsa

**Actions:**
- ☑ Message
- ☐ Reported

## Message for a Post

*[Messaging interface screenshot would be inserted here]*

## Report a Post

*[Report interface screenshot would be inserted here]*

## Announcements

*[Announcements interface screenshot would be inserted here]*

## My Posts

*[My Posts interface screenshot would be inserted here]*

## Edit Posts

**Post Type:**
- ☐ I found this item
- ☑ I lost this item

**Form Fields:**
- **Title:** Lost Wallet
- **Description:** Black leather wallet
- **Category:** Wallets ☑
- **Country:** [Select Country]
- **Region:** [Select Region]

[Update]

## Delete a Post

*[Delete confirmation screenshot would be inserted here]*

## Contact Us

**Contact Form:**
- **Your Name:** [Input field]
- **Your Email:** [Input field]
- **Subject:** [Input field]
- **Message:** [Text area]

[Send Message]

## Upload a Post

*[Upload interface screenshot would be inserted here]*

**Features:**
- Location on Map (Click on the map to set pin point)
- Image upload
- Form fields for item details

## Chatting System

*[Chat interface screenshot would be inserted here]*

---

# 8. Conclusion

The Found and Lost system provides a simple and effective solution for managing lost and found items through a centralized web-based platform. It allows users to post, search, and communicate easily, increasing the chances of recovering lost belongings.

With administrative controls to manage posts and users, the system ensures reliability and proper operation. Overall, the project demonstrates how technology can efficiently solve a common real-life problem and support community cooperation.

---

# 9. Future Considerations

To further enhance and expand the Found and Lost system, the following future improvements are proposed:

1. **Real-Time Notifications**
   - Implement push notifications for new matches and messages

2. **Advanced Search and Filtering**
   - Add smarter filters based on date, exact location, item condition, and category

3. **User Verification System**
   - Introduce user verification to increase trust and reduce fake posts

4. **Messaging Enhancements**
   - Improve the messaging system with real-time chat and attachment support

5. **Analytics and Insights**
   - Provide admins with statistics on most lost items, active users, and recovery rates

6. **Mobile Optimization**
   - Further optimize the platform for mobile devices or develop a mobile application

7. **Location-Based Services**
   - Use maps and GPS to show nearby lost and found items

---

*End of Report*

