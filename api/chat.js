import request from '../utils/request.js'

// 获取对话列表
export function getChatList(data) {
   return request('/chat/list', 'POST', data)
}

// 创建对话
export function addChat(data) {
  return request('/chat/add', 'POST', data)
}

// 删除对话
export function delChat(data) {
  return request('/chat/delete', 'POST', data)
}

// 获取对话
export function getChatDetail(data) {
  return request('/chat/get', 'POST', data)
} 

// 获取全部对话
export function getAllChatDetail(data) {
  return request('/chat/get/full', 'POST', data)
} 

// 添加对话消息
export function addMsg(data) {
  return request('/chat/msg/add', 'POST', data)
}

// 添加图片消息
export function addImageMsg(data) {
  return request('/chat/msg/add/image', 'POST', data)
}

// 获取对话消息
export function getMsg(data) {
  return request('/chat/msg/get', 'POST', data)
}

// 查询对话消息列表
export function getMsgList(data) {
  return request('/chat/msg/list', 'POST', data)
}

// 查询符合条件的对话消息数量
export function getMsgCount(data) {
  return request('/chat/msg/count', 'POST', data)
}

// 设置消息已读
export function readChatMsg(data) {
  return request('/chat/msg/read', 'POST', data)
}

// 设置一组消息已读
export function readChatListMsg(data) {
  return request('/chat/msg/read/list', 'POST', data)
}

// 删除对话消息
export function delChatMsg(data) {
  return request('/chat/msg/delete', 'POST', data)
}

// 删除一组对话消息
export function delGroupMsg(data) {
  return request('/chat/msg/delete/list', 'POST', data)
}