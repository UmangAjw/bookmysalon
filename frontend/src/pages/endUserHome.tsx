import React from "react";
import {
  Typography,
  Box,
  Container,
  Card,
  CardContent,
  Skeleton,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useEndUser } from "../context/endUserContext";

const EndUserHome: React.FC = () => {
  const navigate = useNavigate();
  const { filteredSalons, loading } = useEndUser();

  const gradients = [
    "linear-gradient(135deg, rgba(255,99,71,0.7), rgba(255,218,185,0.7))",
    "linear-gradient(135deg, rgba(255,140,0,0.7), rgba(255,215,0,0.7))",
    "linear-gradient(135deg, rgba(255,20,147,0.7), rgba(255,182,193,0.7))",
    "linear-gradient(135deg, rgba(186,85,211,0.7), rgba(221,160,221,0.7))",
    "linear-gradient(135deg, rgba(0,191,255,0.7), rgba(135,206,250,0.7))",
    "linear-gradient(135deg, rgba(34,139,34,0.7), rgba(144,238,144,0.7))",
    "linear-gradient(135deg, rgba(255,105,180,0.7), rgba(255,240,245,0.7))",
    "linear-gradient(135deg, rgba(255,69,0,0.7), rgba(255,215,180,0.7))",
    "linear-gradient(135deg, rgba(70,130,180,0.7), rgba(176,224,230,0.7))",
    "linear-gradient(135deg, rgba(106,90,205,0.7), rgba(173,216,230,0.7))",
    "linear-gradient(135deg, rgba(199,21,133,0.7), rgba(255,160,122,0.7))",
    "linear-gradient(135deg, rgba(60,179,113,0.7), rgba(152,251,152,0.7))",
    "linear-gradient(135deg, rgba(255,215,0,0.7), rgba(255,250,205,0.7))",
    "linear-gradient(135deg, rgba(123,104,238,0.7), rgba(218,112,214,0.7))",
    "linear-gradient(135deg, rgba(0,128,128,0.7), rgba(175,238,238,0.7))",
    "linear-gradient(135deg, rgba(255,165,0,0.7), rgba(255,239,130,0.7))",
    "linear-gradient(135deg, rgba(46,139,87,0.7), rgba(102,205,170,0.7))",
    "linear-gradient(135deg, rgba(138,43,226,0.7), rgba(221,160,221,0.7))",
    "linear-gradient(135deg, rgba(210,105,30,0.7), rgba(244,164,96,0.7))",
    "linear-gradient(135deg, rgba(75,0,130,0.7), rgba(186,85,211,0.7))",
  ];

  function getRandomGradient(seed: string | number) {
    const MAX_INDEX = 19;
    const str = seed.toString();
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) % 9973;
    }
    const index = hash % (MAX_INDEX + 1);
    return gradients[index];
  }

  // 👇 Skeleton placeholder while loading
  const renderSkeletons = () => {
    return (
      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(3, 1fr)",
            lg: "repeat(4, 1fr)",
          },
        }}
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <Card
            key={idx}
            sx={{
              borderRadius: "12px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Skeleton
              variant="rectangular"
              height={160}
              animation="wave"
              sx={{ borderTopLeftRadius: "12px", borderTopRightRadius: "12px" }}
            />
            <CardContent>
              <Skeleton
                variant="text"
                width="70%"
                height={28}
                animation="wave"
              />
              <Skeleton
                variant="text"
                width="40%"
                height={20}
                animation="wave"
              />
            </CardContent>
          </Card>
        ))}
      </Box>
    );
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Container sx={{ py: 6 }}>
        {loading ? (
          renderSkeletons()
        ) : filteredSalons.length === 0 ? (
          <Box sx={{ textAlign: "center", color: "#999", mt: 4 }}>
            No salons found.
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gap: 3,
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                md: "repeat(3, 1fr)",
                lg: "repeat(4, 1fr)",
              },
            }}
          >
            {filteredSalons.map((salon) => (
              <Card
                key={salon.salonId}
                sx={{
                  cursor: "pointer",
                  borderRadius: "12px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  "&:hover": {
                    transform: "scale(1.02)",
                    transition: "0.2s ease",
                  },
                }}
                onClick={() => navigate(`/salon/${salon.salonId}`)}
              >
                <Box
                  sx={{
                    position: "relative",
                    height: 160,
                    borderTopLeftRadius: "12px",
                    borderTopRightRadius: "12px",
                    overflow: "hidden",
                    "&:hover img": {
                      transform: "scale(1.05)",
                      transition: "0.3s ease",
                    },
                  }}
                >
                  <Box
                    component="img"
                    src="/assets/salon-objects.jpg"
                    alt={salon.name}
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      opacity: 0.5,
                      filter: "brightness(0.9)",
                    }}
                  />
                  <Box
                    sx={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      background: getRandomGradient(salon.salonId),
                      opacity: 0.6,
                      pointerEvents: "none",
                    }}
                  />
                </Box>
                <CardContent sx={{ flexGrow: 1, minHeight: 80 }}>
                  <Typography variant="h6" fontWeight={600}>
                    {salon.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {salon.address.city}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default EndUserHome;
