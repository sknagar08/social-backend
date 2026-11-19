import mongoose, { isValidObjectId } from "mongoose";
import { Tweet } from "../models/tweet.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createTweet = asyncHandler(async (req, res) => {
  const { content } = req.body;

  if (!content?.trim()) {
    throw new ApiError(
      400,
      "Content is required; What will we save if there will be no content :)"
    );
  }

  const tweet = await Tweet.create({
    content: content.trim(),
    owner: req.user._id,
  });

  res.status(201).json(new ApiResponse(201, tweet, "Tweet added successfully"));
});

export const getUserTweets = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, "Please provide a valid user id");
  }

  if (!(await User.exists({ _id: userId }))) {
    throw new ApiError(404, "User not found");
  }

  const tweets = await Tweet.find({ owner: userId });

  res
    .status(200)
    .json(new ApiResponse(200, tweets, "Tweets fetched successfully"));
});

export const updateTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!mongoose.isValidObjectId(tweetId)) {
    throw new ApiError(400, "Please provide a valid tweet id");
  }

  const tweet = await Tweet.findById(tweetId);

  if (!tweet) {
    throw new ApiError(404, "Tweet not found");
  }

  if (!tweet.owner.equals(req.user._id)) {
    throw new ApiError(401, "You are not authorized to edit this tweet");
  }

  const { content } = req.body;

  if (!content?.trim()) {
    throw new ApiError(400, "Please provide some content to update tweet.");
  }

  if (tweet.content === content.trim()) {
    res
      .status(200)
      .json(new ApiResponse(200, tweet, "Tweet content is same as previous"));
  } else {
    tweet.content = content.trim();
    const updatedTweet = await tweet.save({ validateBeforeSave: false });
    res
      .status(200)
      .json(new ApiResponse(200, updatedTweet, "Tweet updated successfully"));
  }
});

export const deleteTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!mongoose.isValidObjectId(tweetId)) {
    throw new ApiError(400, "Please provide a valid tweet id");
  }

  const tweet = await Tweet.findById(tweetId);
  if (!tweet) {
    throw new ApiError(404, "Tweet not found");
  }

  if (!tweet.owner.equals(req.user._id)) {
    throw new ApiError(401, "You are not authorized to delete this tweet");
  }

  await Tweet.deleteOne({ _id: tweet._id });

  res.status(200).json(new ApiResponse(200, {}, "Tweet deleted successfully"));
});
