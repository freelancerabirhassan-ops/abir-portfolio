export type VideoItem = {
  id: string;
  vimeoUrl: string;
  title: string;
  tags: string[];
  aspectRatio?: string;
};

export const motionVideos: VideoItem[] = [
  {
    id: "m1",
    vimeoUrl: "https://vimeo.com/1200841518?fl=ip&fe=ec",
    title: "Smartphone Product Reveal",
    tags: ["Product Visualization", "3D Rendering"],
  },
  {
    id: "m2",
    vimeoUrl: "https://vimeo.com/1200841517?fl=ip&fe=ec",
    title: "Animated History of Pizza",
    tags: ["Motion Graphics", "Cutout Animation"],
  },
  {
    id: "m3",
    vimeoUrl: "https://vimeo.com/1200841519?fl=ip&fe=ec",
    title: "3D Beverage Commercial",
    tags: ["3D Animation", "Fluid Simulation"],
  }
];

export const ugcVideos: VideoItem[] = [
  {
    id: "u1",
    vimeoUrl: "https://vimeo.com/1202394034?share=copy&fl=sv&fe=ci",
    title: "UGC Video 1",
    tags: ["Short", "UGC"],
    aspectRatio: "9/16",
  },
  {
    id: "u2",
    vimeoUrl: "https://vimeo.com/1202394035?share=copy&fl=sv&fe=ci",
    title: "UGC Video 2",
    tags: ["Short", "UGC"],
    aspectRatio: "9/16",
  },
  {
    id: "u3",
    vimeoUrl: "https://vimeo.com/1202394036?share=copy&fl=sv&fe=ci",
    title: "UGC Video 3",
    tags: ["Short", "UGC"],
    aspectRatio: "9/16",
  },
  {
    id: "u4",
    vimeoUrl: "https://vimeo.com/1202393427?share=copy&fl=sv&fe=ci",
    title: "UGC Video 4",
    tags: ["Short", "UGC"],
    aspectRatio: "9/16",
  },
  {
    id: "u5",
    vimeoUrl: "https://vimeo.com/1202394037?share=copy&fl=sv&fe=ci",
    title: "UGC Video 5",
    tags: ["Short", "UGC"],
    aspectRatio: "9/16",
  },
];