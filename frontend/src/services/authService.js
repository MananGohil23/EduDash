import axios from 'axios'
import { API_ROOT } from './apiConfig'

const API = `${API_ROOT}/auth`

export const loginUser = async (userData) => {

  const response = await axios.post(
    `${API}/login`,
    userData
  )

  return response.data
}

export const registerUser = async (userData) => {

  const response = await axios.post(
    `${API}/register`,
    userData
  )

  return response.data
}
