# DAZIPAL – Activity Partner Finder (WeChat Mini Program)

DAZIPAL (搭子派) is a social WeChat Mini Program for finding a *dazi* (搭子): a partner for a shared activity such as travel, food, sports or hobbies. Users post what they want to do, where and when. Others browse by interest or region, save posts and start a one-to-one chat.

**Stack:** uni-app (Vue) · Vuex · Vant Weapp · WeChat login (phone number) · REST API

> This is a production Mini Program. The back end is a separate service and is not part of this repository.

## Features

**Discover**
- Home page with an activity banner, interest categories, popular regions and a "partner explore" feed.
- Filter dialog by interest, region and month. Detail page with an image banner.
- Bookmark posts and view your saved list.

**Post**
- Create and edit a post with images, a date, a region and a description. Images go up with `uni.uploadFile`.
- **Content moderation states in the UI.** Every image carries a review status. The UI shows the image when it is approved, a "violation" mask when it is rejected, and a "reviewing" placeholder while it waits.

**Chat**
- Conversation list and one-to-one chat with text and image messages.
- New messages arrive by **polling**, with an auto-scrolling `scroll-view`, read receipts (single message and batch) and unread counts.

**Account**
- **One-tap WeChat login** with `open-type="getPhoneNumber"` and `wx.login`, plus SMS login as a fallback.
- Profile, avatar upload, password change, message notifications, privacy policy and terms pages.
- An admin role can create, edit or delete any post, using the admin endpoints.

## Project structure

```
api/        # REST wrappers: login, user, push (posts), chat
pages/
  index/    # tab pages: Home, Add (post), Chat list, Collect (saved), Settings
  detail/   # post detail, banner detail, filter dialog
  chat/     # one-to-one chat
  login/    # WeChat / SMS login, personal center
  my/       # password, avatar, notices, privacy, terms
store/      # Vuex (user state, token)
utils/      # request wrapper (token injection, errors), env config, storage
```

## Running locally

1. Open the project in **HBuilderX**.
2. Run → Mini Program → WeChat DevTools.
3. The API base URL is set in `utils/dev.env.js` and `utils/prod.env.js`.

## What I focused on

- Building a complete social product flow on WeChat: login → post → discover → chat.
- Handling WeChat-specific constraints: phone-number login, `uploadFile` for media, and custom navigation and tab bar heights.
- Clear UI states for asynchronous content moderation, so users always know why an image is hidden.
