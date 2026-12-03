"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PortfolioUpload } from "@/components/portfolio-upload";
import {
  ArrowLeft,
  Plus,
  X,
  Calendar,
  Clock,
  Camera,
  Eye,
  Edit,
  Trash2,
  Grid3X3,
  List,
} from "lucide-react";
import { FaRupeeSign } from "react-icons/fa";

// Work Categories
const workCategories = [
  "Plumbing",
  "Electrical",
  "Carpentry",
  "Painting",
  "Cleaning",
  "Gardening",
  "AC Repair",
  "Appliance Repair",
  "Masonry",
  "Welding",
  "Roofing",
  "Flooring",
  "Interior Design",
  "Renovation",
  "Maintenance",
];

// Project Complexity Levels
const complexityLevels = [
  {
    level: "Simple",
    color:
      "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300",
    description: "Basic repair/maintenance",
  },
  {
    level: "Moderate",
    color:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300",
    description: "Standard installation",
  },
  {
    level: "Complex",
    color:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300",
    description: "Advanced project",
  },
  {
    level: "Expert",
    color: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300",
    description: "Specialized work",
  },
];

// Work Image Component with fallback and lightbox
function WorkPreviewImage({
  src,
  alt,
  className,
  onClick,
}: {
  src: string;
  alt: string;
  className: string;
  onClick?: () => void;
}) {
  const [imageError, setImageError] = useState(false);

  if (!src || !src.trim() || imageError) {
    return (
      <div className="w-full h-48 bg-muted rounded-lg flex items-center justify-center border border-border">
        <div className="text-center">
          <Camera className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <span className="text-gray-500 text-sm">No Image</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative cursor-pointer group" onClick={onClick}>
      <Image
        src={src}
        alt={alt}
        width={400}
        height={300}
        className={`${className} transition-transform duration-300 `}
        style={{ width: "100%", height: "auto" }}
        onError={() => setImageError(true)}
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 rounded-lg flex items-center justify-center">
        <Eye className="h-6 w-6 text-white  duration-300" />
      </div>
    </div>
  );
}

type PreviousWork = {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  category: string;
  dateCompleted: string;
  duration: string;
  complexity: string;
  costRange: string;
  clientRating?: number;
};

const initialWork = {
  title: "",
  description: "",
  category: "",
  dateCompleted: "",
  duration: "",
  complexity: "Simple",
  costRange: "",
  clientRating: 5,
};

export default function PreviousWorkPage() {
  const router = useRouter();
  const [previousWorks, setPreviousWorks] = useState<PreviousWork[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingWork, setEditingWork] = useState<PreviousWork | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const [newWork, setNewWork] = useState(initialWork);
  const [photo, setPhoto] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("previousWorks");
      if (saved) setPreviousWorks(JSON.parse(saved));
    } catch {
      setUploadError("The saved portfolio could not be opened.");
    }
  }, []);

  function saveDraft(works: PreviousWork[]) {
    sessionStorage.setItem("previousWorks", JSON.stringify(works));
    setPreviousWorks(works);
  }

  function openForm(work?: PreviousWork) {
    setEditingWork(work ?? null);
    setNewWork(work ? { ...work, clientRating: work.clientRating ?? 5 } : initialWork);
    setPhoto(null);
    setUploadError(undefined);
    setShowAddForm(true);
  }

  async function addWork() {
    if (!newWork.title.trim() || (!photo && !editingWork?.imageUrl) || uploading) return;
    setUploading(true);
    setUploadError(undefined);
    try {
      let imageUrl = editingWork?.imageUrl;
      if (photo) {
        const body = new FormData();
        body.set("file", photo);
        body.set("type", "work");
        const response = await fetch("/api/upload", { method: "POST", body });
        const result = await response.json();
        if (!response.ok || typeof result.url !== "string") {
          throw new Error(result.error || "Couldn’t upload the photo. Try again.");
        }
        imageUrl = result.url;
      }
      const work = { ...newWork, id: editingWork?.id ?? crypto.randomUUID(), title: newWork.title.trim(), imageUrl };
      saveDraft(editingWork ? previousWorks.map((item) => item.id === work.id ? work : item) : [...previousWorks, work]);
      setShowAddForm(false);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Couldn’t save the project. Try again.");
    } finally {
      setUploading(false);
    }
  }

  function handleContinue() {
    router.push("/onboarding/preview");
  }

  function handleSkip() {
    router.push("/onboarding/preview");
  }

  const filteredWorks =
    selectedCategory === "All"
      ? previousWorks
      : previousWorks.filter((work) => work.category === selectedCategory);

  return (
    <div>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div
          className="mb-8"
        >
          <Button
            variant="ghost"
            disabled={uploading} onClick={() => router.push("/onboarding/worker-details")}
            className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Details
          </Button>

          <div>
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              Add portfolio projects
            </h1>
            <p className="text-muted-foreground text-lg">
              Optional. Add a photo and a few details about a job you’ve completed.
            </p>
          </div>
        </div>

        {/* Stats and Actions */}
        <div
          className="flex flex-col md:flex-row justify-between items-center mb-8 p-4 bg-card rounded-lg border"
        >
          <div className="flex items-center space-x-6 mb-4 md:mb-0">
            <div className="text-center">
              <div className="text-2xl font-semibold text-foreground">
                {previousWorks.length}
              </div>
              <div className="text-sm text-muted-foreground">
                Projects
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-semibold text-foreground">
                {previousWorks.reduce(
                  (acc, work) => acc + Number(Boolean(work.imageUrl)),
                  0
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                Photos
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-card rounded-lg p-1 border border-border">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-8 px-3"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-8 px-3"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            {/* Add Work Button */}
            <Button
              onClick={() => openForm()} disabled={uploading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Project
            </Button>
          </div>
        </div>

        {/* Category Filter */}
        {previousWorks.length > 0 && (
          <div
            className="mb-6"
          >
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={selectedCategory === "All" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("All")}
              >
                All ({previousWorks.length})
              </Badge>
              {[...new Set(previousWorks.map((work) => work.category))].map(
                (category) => {
                  const count = previousWorks.filter(
                    (work) => work.category === category
                  ).length;
                  return (
                    <Badge
                      key={category}
                      variant={
                        selectedCategory === category ? "default" : "outline"
                      }
                      className="cursor-pointer"
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category} ({count})
                    </Badge>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* Add Work Form */}
        <>
          {showAddForm && (
            <div
              className="mb-8"
            >
              <Card className="border-2 border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-foreground">
                      Add New Project
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAddForm(false)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Basic Info */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Project Title *
                        </label>
                        <Input
                          placeholder="e.g., Kitchen Renovation, Bathroom Plumbing"
                          value={newWork.title}
                          onChange={(e) =>
                            setNewWork({ ...newWork, title: e.target.value })
                          }
                          className="border-border bg-card focus:border-ring"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Category
                        </label>
                        <select
                          value={newWork.category}
                          onChange={(e) =>
                            setNewWork({
                              ...newWork,
                              category: e.target.value,
                            })
                          }
                          className="w-full p-2 border border-border rounded-md bg-card text-foreground focus:border-ring focus:outline-none"
                        >
                          <option value="">Select category</option>
                          {workCategories.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Complexity Level
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {complexityLevels.map((level) => (
                            <div
                              key={level.level}
                              className={`p-3 rounded-lg border cursor-pointer  ${
                                newWork.complexity === level.level
                                  ? "border-blue-500 bg-accent shadow-sm"
                                  : "border-border hover:border-blue-300 dark:hover:border-blue-600"
                              }`}
                              onClick={() =>
                                setNewWork({
                                  ...newWork,
                                  complexity: level.level,
                                })
                              }
                            >
                              <div className="text-sm font-medium text-foreground">
                                {level.level}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {level.description}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">
                            Date Completed
                          </label>
                          <Input
                            type="date"
                            value={newWork.dateCompleted}
                            onChange={(e) =>
                              setNewWork({
                                ...newWork,
                                dateCompleted: e.target.value,
                              })
                            }
                            className="border-border bg-card focus:border-ring"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">
                            Duration
                          </label>
                          <Input
                            placeholder="e.g., 2 days, 1 week"
                            value={newWork.duration}
                            onChange={(e) =>
                              setNewWork({
                                ...newWork,
                                duration: e.target.value,
                              })
                            }
                            className="border-border bg-card focus:border-ring"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Images and Details */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Project Image *
                        </label>
                        <PortfolioUpload file={photo} onChange={setPhoto} uploading={uploading} existing={Boolean(editingWork?.imageUrl)} />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Description
                        </label>
                        <Textarea
                          placeholder="Describe the work you did, challenges faced, materials used..."
                          value={newWork.description}
                          onChange={(e) =>
                            setNewWork({
                              ...newWork,
                              description: e.target.value,
                            })
                          }
                          className="border-border bg-card focus:border-ring min-h-24"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          Cost Range (Optional)
                        </label>
                        <Input
                          placeholder="e.g., ₹5,000 - ₹10,000"
                          value={newWork.costRange}
                          onChange={(e) =>
                            setNewWork({
                              ...newWork,
                              costRange: e.target.value,
                            })
                          }
                          className="border-border bg-card focus:border-ring"
                        />
                      </div>
                    </div>
                  </div>

                  {uploadError && <p role="alert" className="mt-3 text-sm text-destructive">{uploadError}</p>}
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                    <Button
                      variant="outline"
                      disabled={uploading}
                      onClick={() => setShowAddForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={addWork}
                      disabled={uploading || !newWork.title.trim() || (!photo && !editingWork?.imageUrl)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      {uploading ? "Uploading…" : editingWork ? "Save changes" : "Add project"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>

        {/* Portfolio Grid */}
        {filteredWorks.length > 0 ? (
          <div
            className="mb-8"
          >
            <div
              className={`grid gap-6 ${
                viewMode === "grid"
                  ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-1"
              }`}
            >
              {filteredWorks.map((work) => (
                <div
                  key={work.id}
                  className="group"
                >
                  <Card className="border-2 border-border bg-card duration-300">
                    <CardContent className="p-0">
                      {/* Image */}
                      <div className="relative">
                        {work.imageUrl && (
                          <WorkPreviewImage
                            src={work.imageUrl!}
                            alt={work.title}
                            className="w-full h-48 object-cover rounded-t-lg"
                            onClick={() =>
                              setLightboxImage(work.imageUrl!)
                            }
                          />
                        )}

                        {/* Action Buttons */}
                        <div className="absolute top-2 right-2 flex space-x-1 ">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 bg-white/80 hover:bg-white"
                            aria-label="Edit project" disabled={uploading} onClick={() => openForm(work)}
                          >
                            <Edit className="h-4 w-4 text-gray-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 bg-white/80 hover:bg-white text-red-600 hover:text-red-700"
                            aria-label="Remove project" disabled={uploading} onClick={() => saveDraft(previousWorks.filter((item) => item.id !== work.id))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold text-foreground text-lg">
                            {work.title}
                          </h4>
                          {work.category && (
                            <Badge variant="outline" className="text-xs">
                              {work.category}
                            </Badge>
                          )}
                        </div>

                        {work.description && (
                          <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                            {work.description}
                          </p>
                        )}

                        {/* Metadata */}
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          {work.dateCompleted && (
                            <div className="flex items-center">
                              <Calendar className="h-3 w-3 mr-1" />
                              {new Date(
                                work.dateCompleted
                              ).toLocaleDateString()}
                            </div>
                          )}
                          {work.duration && (
                            <div className="flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {work.duration}
                            </div>
                          )}
                          {work.costRange && (
                            <div className="flex items-center">
                              <FaRupeeSign className="h-3 w-3 mr-1" />
                              {work.costRange}
                            </div>
                          )}
                        </div>

                        {/* Complexity Badge */}
                        <div className="mt-3">
                          <Badge
                            variant="outline"
                            className={
                              complexityLevels.find(
                                (level) => level.level === work.complexity
                              )?.color
                            }
                          >
                            {work.complexity}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Empty State */
          <div
            className="text-center py-12"
          >
            <div className="bg-accent rounded-xl p-8 max-w-md mx-auto border-2 border-blue-200/50 border-border">
              <Camera className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No Projects Yet
              </h3>
              <p className="text-muted-foreground mb-6">
                Add your first project to start building your portfolio and
                attract more customers.
              </p>
              <Button
                onClick={() => openForm()} disabled={uploading}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Project
              </Button>
            </div>
          </div>
        )}

        {/* Lightbox */}
        <>
          {lightboxImage && (
            <div
              className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
              onClick={() => setLightboxImage(null)}
            >
              <div
                className="relative max-w-4xl max-h-full"
                onClick={(e) => e.stopPropagation()}
              >
                <Image
                  src={lightboxImage}
                  alt="Project preview"
                  width={800}
                  height={600}
                  className="rounded-lg max-h-screen object-contain"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute top-2 right-2 text-white hover:bg-white/20"
                  onClick={() => setLightboxImage(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>

        {/* Action Buttons */}
        <div
          className="flex flex-col sm:flex-row gap-4 justify-between"
        >
          <Button
            variant="outline"
            onClick={handleSkip} disabled={uploading}
            className="border-border hover:bg-muted"
          >
            Skip for Now
          </Button>

            <Button
              onClick={handleContinue} disabled={uploading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Continue to Preview
              {previousWorks.length > 0 && (
                <span className="ml-2 bg-blue-700 text-white px-2 py-0.5 rounded-full text-xs">
                  {previousWorks.length}
                </span>
              )}
            </Button>
        </div>
      </div>
    </div>
  );
}
