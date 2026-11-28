import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import { Video } from "../models/video.model.js";

export const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name?.trim()) {
    throw new ApiError(400, "Playlist name is required");
  }

  try {
    const playlist = await Playlist.create({
      name: name.trim().toLowerCase(),
      description: description?.trim() || undefined,
      owner: req.user._id,
    });

    res
      .status(201)
      .json(new ApiResponse(201, playlist, "Playlist created successfully"));
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "Playlist with this name already exists");
    }

    throw new ApiError(500, "Some error occured while creating playlist");
  }
});

export const getUserPlaylists = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!userId) {
    throw new ApiError(400, "Please provide a user id");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, "Please provide a valid user id");
  }

  if (!(await User.exists({ _id: userId }))) {
    throw new ApiError(404, "User not found");
  }

  const playlists = await Playlist.find({ owner: userId });

  res
    .status(200)
    .json(new ApiResponse(200, playlists, "Playlists fetched successfully"));
});

export const getPlaylistById = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new ApiError(400, "Please provide a valid playlist id");
  }

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  res
    .status(200)
    .json(new ApiResponse(200, playlist, "Playlist fetched successfully"));
});

export const addVideoToPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!playlistId || !videoId) {
    throw new ApiError(400, "Playlist id and video id are required");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new ApiError(400, "Please provide a valid playlist id");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new ApiError(400, "Please provide a valid video id");
  }

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (!playlist.owner.equals(req.user._id)) {
    throw new ApiError(
      401,
      "You are not authorised to add video in this playlist"
    );
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  if (playlist.videos.find((val) => val.equals(videoId))) {
    throw new ApiError(409, "Video already exists");
  }

  playlist.videos.push(video._id);
  const updatedPlaylist = await playlist.save({ validateBeforeSave: false });

  res
    .status(200)
    .json(new ApiResponse(200, updatedPlaylist, "Video added successfully"));
});

export const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!playlistId || !videoId) {
    throw new ApiError(400, "Playlist id and video id are required");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new ApiError(400, "Please provide a valid playlist id");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new ApiError(400, "Please provide a valid video id");
  }

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (!playlist.owner.equals(req.user._id)) {
    throw new ApiError(
      401,
      "You are not authorised to remove video from this playlist"
    );
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  if (!playlist.videos.find((val) => val.equals(videoId))) {
    throw new ApiError(404, "Video doesn't exists in the playlist");
  }

  const updatedPlaylist = await Playlist.findOneAndUpdate(
    { _id: playlist._id },
    { $pull: { videos: video._id } },
    { returnDocument: "after" }
  );

  res
    .status(200)
    .json(new ApiResponse(200, updatedPlaylist, "Video removed successfully"));
});

export const deletePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new ApiError(400, "Please provide a valid playlist id");
  }

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (!playlist.owner.equals(req.user._id)) {
    throw new ApiError(401, "You can not delete this playlist");
  }

  await Playlist.deleteOne({ _id: playlist._id });

  res
    .status(200)
    .json(new ApiResponse(200, {}, "Playlist deleted successfully"));
});

export const updatePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { name, description } = req.body;

  const trimmedName = name?.trim().toLowerCase();
  const trimmedDesc = description?.trim() || undefined;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new ApiError(400, "Please provide a valid playlist id");
  }

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (!name) {
    throw new ApiError(400, "Name is required");
  }

  if (playlist.name === trimmedName && playlist.description === trimmedDesc) {
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          playlist,
          "Name and description are same as previous"
        )
      );
  }

  playlist.name = trimmedName;
  playlist.description = trimmedDesc;
  const updatedPlaylist = await playlist.save({ validateBeforeSave: false });

  res
    .status(200)
    .json(
      new ApiResponse(200, updatedPlaylist, "Playlist updated successfully")
    );
});
