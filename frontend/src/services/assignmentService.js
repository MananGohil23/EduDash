import axios from "axios";
import { API_ROOT, authHeaders } from "./apiConfig";

const API = `${API_ROOT}/assignments`;

export const getAssignments = async () => {
    const response = await axios.get(API, {
        headers: authHeaders()
    });

    return response.data;
};

export const createAssignment = async (assignmentData) => {
    const response = await axios.post(API, assignmentData, {
        headers: authHeaders()
    });

    return response.data;
};

export const submitAssignment = async (id) => {
    const response = await axios.put(`${API}/${id}`, {}, {
        headers: authHeaders()
    });

    return response.data;
};

export const deleteAssignment = async (id) => {
    const response = await axios.delete(`${API}/${id}`, {
        headers: authHeaders()
    });

    return response.data;
};
