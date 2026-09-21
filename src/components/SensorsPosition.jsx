import React, { useEffect, useState } from 'react';
import { Typography } from '@mui/material';
import { Box, Html } from '@react-three/drei';
import api from '../services/api';

export default function SensorsPosition({ onMarkerClick }){
  const [leavesPoints, setLeavesPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);


    useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/assets/6ecdf35a-22bf-40ec-a502-6a1a892c3eb5.json');

        const data = response.data;
        const leavesPointsData = data.map(point => [point.X, point.Y, point.Z, point.name]);

        setLeavesPoints(leavesPointsData);
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading)
    return (
      <Box scale={[1, 1, 1]}>
        <meshStandardMaterial color='red' />
      </Box>
    );

    


    if (loading) return <Box scale={[1,1,1]}><meshStandardMaterial color='red' /></Box>
    if (error) return <Box scale={[1,1,1]}><meshStandardMaterial color='yellow' /></Box>    
    if (!leavesPoints.length) return <Box scale={[1,1,1]}><meshStandardMaterial color='blue' /></Box>
    


    console.log(leavesPoints.length, 'leaves points')

  return (
    <>
      {leavesPoints.map((pos, index) => (
        <group key={index} position={[pos[0], pos[1], pos[2]]}>
          <Box 
            args={[0.5, 0.5, 0.5]}
            onClick={(e) => {
              e.stopPropagation();
              console.log('Sensor marker clicked:', pos[3]);
              if (onMarkerClick) {
                onMarkerClick(pos[3], [pos[0], pos[1], pos[2]]);
              }
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
            }}
          >
            <meshStandardMaterial color='grey' />
          </Box>
          <Html
            center
            distanceFactor={10}
            pointerEvents="none"
            style={{ pointerEvents: 'none' }}
          >
            <Typography variant='h6' fontSize="100px" fontFamily="manrope" color="blue" sx={{ml:8, mb:20}}>
              {pos[3]}
            </Typography>
          </Html>
        </group>
      ))}
      {/* <Box scale={[1, 1, 1]}>
        <meshStandardMaterial color='blue' />
      </Box> */}
        {/* {
            leavesPoints.length > 0 && leavesPoints.map((pos, index) => (
                <Box
                    key={index}
                    position={[pos[0], pos[1], pos[2]]}
                    args={[0.5, 0.5, 0.5]}
                >
                    <meshStandardMaterial color='red' />
                    
                    <Html
                        center
                        distanceFactor={10}
                    >
                        <Typography variant='h6' fontSize="100px" fontFamily="manrope" color="red" sx={{ml:8, mb:20}}>
                                    {pos[3]}
                        </Typography>
                    </Html>
                    
                </Box>
            ))
        } */}


    </>
  );
}
